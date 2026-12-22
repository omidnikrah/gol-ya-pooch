import { randomBytes, randomInt, randomUUID } from 'crypto';

import {
  BOT_ID_PREFIX,
  GameSize,
  GameState,
  PublicGameState,
} from '@gol-ya-pooch/shared';
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import Redis from 'ioredis';

import { freeTeam, joinTeam, members, newGameState } from './game.rules';
import { gameError } from '../../common/game-error';
import { KeyedLock } from '../../common/utils/keyed-lock';

export const normalizeRoomRef = (value: string) =>
  value
    .trim()
    .replace(/\s+/g, '')
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));

const isShortCode = (ref: string) => /^\d{6}$/.test(ref);

// Keep a retired code reserved long enough to say the table expired,
// instead of looking like a code that never existed.
const EXPIRED_ROOM_CODE = 'expired';
const EXPIRED_CODE_TTL_SECONDS = 30 * 60;
const INACTIVITY_LIMIT_MS = 30 * 60 * 1000;
const ROOM_TTL_SECONDS = 2 * 60 * 60;
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const CREATE_DEDUPE_TTL_SECONDS = 120;

// Only failed lookups count. The per-IP ceiling leaves room for a carrier NAT
// full of honest players and still caps a script that keeps minting sessions.
const FAILED_LOOKUPS_PER_PLAYER = 20;
const FAILED_LOOKUPS_PER_IP = 300;
const NEW_SESSIONS_PER_IP = 120;
const RATE_LIMIT_WINDOW_SECONDS = 60;

const openRoomsKey = (size: number) => `open-rooms:${size}`;

@Injectable()
export class GameService {
  private readonly logger = new Logger(GameService.name);
  readonly locks = new KeyedLock();

  constructor(private readonly redisClient: Redis) {}

  async resolveSession(token: unknown, ip: string) {
    if (typeof token === 'string' && /^[\w-]{43}$/.test(token)) {
      const playerId = await this.redisClient.get(`session:${token}`);
      if (playerId) {
        await this.redisClient.expire(`session:${token}`, SESSION_TTL_SECONDS);
        return { playerId, token };
      }
    }

    await this.bump(`rl:session:${ip}`, NEW_SESSIONS_PER_IP);
    const fresh = {
      playerId: randomUUID(),
      token: randomBytes(32).toString('base64url'),
    };
    await this.redisClient.set(
      `session:${fresh.token}`,
      fresh.playerId,
      'EX',
      SESSION_TTL_SECONDS,
    );
    return fresh;
  }

  seatOf(playerId: string) {
    return this.redisClient.get(`player:${playerId}`);
  }

  async setSeat(playerId: string, gameId: string | null) {
    if (gameId) {
      await this.redisClient.set(
        `player:${playerId}`,
        gameId,
        'EX',
        ROOM_TTL_SECONDS,
      );
    } else {
      await this.redisClient.del(`player:${playerId}`);
    }
  }

  async resolveRoomId(ref: string): Promise<string> {
    const roomRef = normalizeRoomRef(ref ?? '');
    if (!roomRef) throw gameError('game_not_found', 'game does not exist');
    if (!isShortCode(roomRef)) {
      if (await this.redisClient.exists(`game:${roomRef}`)) return roomRef;
      throw gameError('game_not_found', 'game does not exist');
    }

    const mappedId = await this.redisClient.get(`room-code:${roomRef}`);
    if (mappedId === EXPIRED_ROOM_CODE) {
      throw gameError('game_expired', 'game has expired');
    }
    if (!mappedId || mappedId === 'pending') {
      if (await this.redisClient.exists(`game:${roomRef}`)) return roomRef;
      throw gameError('game_not_found', 'game does not exist');
    }
    if (!(await this.redisClient.exists(`game:${mappedId}`))) {
      await this.retireRoomCode(roomRef);
      throw gameError('game_expired', 'game has expired');
    }
    return mappedId;
  }

  async load(gameId: string): Promise<GameState> {
    const gameData = await this.redisClient.get(`game:${gameId}`);
    if (!gameData) throw gameError('game_not_found', 'game does not exist');

    const state: GameState = JSON.parse(gameData);
    if (Date.now() - state.lastActivity > INACTIVITY_LIMIT_MS) {
      await this.deleteRoom(state);
      throw gameError('game_expired', 'game has expired');
    }
    return state;
  }

  async save(state: GameState) {
    state.revision = (state.revision ?? 0) + 1;
    state.lastActivity = Date.now();

    const pipeline = this.redisClient
      .multi()
      .set(
        `game:${state.gameId}`,
        JSON.stringify(state),
        'EX',
        ROOM_TTL_SECONDS,
      );
    if (freeTeam(state))
      pipeline.sadd(openRoomsKey(state.gameSize), state.gameId);
    else pipeline.srem(openRoomsKey(state.gameSize), state.gameId);
    for (const { id } of members(state)) {
      pipeline.expire(`player:${id}`, ROOM_TTL_SECONDS);
    }
    await pipeline.exec();
  }

  async createGameRoom(
    gameSize: GameSize,
    setup?: (state: GameState) => void,
  ): Promise<GameState> {
    // The web app routes, shares, and stores rooms by this UUID.
    const gameId = randomUUID();
    const roomCode = await this.reserveRoomCode(gameId);
    const state = newGameState(gameId, roomCode, gameSize);
    setup?.(state);

    try {
      await this.save(state);
      await this.redisClient.persist(`room-code:${roomCode}`);
    } catch (error) {
      await this.redisClient.del(`room-code:${roomCode}`);
      throw error;
    }
    return state;
  }

  async createGameRoomOnce(
    gameSize: GameSize,
    playerId: string,
    actionId?: string,
  ) {
    if (!actionId) return this.createGameRoom(gameSize);

    const key = `create:${playerId}:${actionId}`;
    return this.locks.run(key, async () => {
      const existing = await this.redisClient.get(key);
      if (existing) return this.load(existing);

      const state = await this.createGameRoom(gameSize);
      await this.redisClient.set(
        key,
        state.gameId,
        'EX',
        CREATE_DEDUPE_TTL_SECONDS,
      );
      return state;
    });
  }

  createBotRoom(): Promise<GameState> {
    return this.createGameRoom(2, (state) =>
      joinTeam(
        state,
        { id: `${BOT_ID_PREFIX}${randomUUID()}`, name: 'Bot' },
        'teamB',
      ),
    );
  }

  async openRooms(gameSize: GameSize) {
    const ids = await this.redisClient.smembers(openRoomsKey(gameSize));
    if (!ids.length) return [];
    const rooms = await this.redisClient.mget(...ids.map((id) => `game:${id}`));
    const seated = (raw: string | null) =>
      raw ? members(JSON.parse(raw) as GameState).length : -1;
    return ids
      .map((id, i) => ({ id, seated: seated(rooms[i]) }))
      .sort((a, b) => b.seated - a.seated)
      .map(({ id }) => id);
  }

  async closeRoom(gameSize: number, gameId: string) {
    await this.redisClient.srem(openRoomsKey(gameSize), gameId);
  }

  async deleteRoom(state: GameState) {
    await this.redisClient
      .multi()
      .del(`game:${state.gameId}`)
      .srem(openRoomsKey(state.gameSize), state.gameId)
      .exec();
    await this.retireRoomCode(state.roomCode);
    const stale = [];
    for (const member of members(state)) {
      if ((await this.seatOf(member.id)) === state.gameId)
        stale.push(`player:${member.id}`);
    }
    if (stale.length) await this.redisClient.del(...stale);
  }

  toPublic(
    state: GameState,
    deadline: PublicGameState['deadline'] = null,
  ): PublicGameState {
    const { objectLocation, recentActions, ...rest } = state;
    return { ...rest, deadline };
  }

  async checkLookupBudget(playerId: string, ip: string, roomRef?: string) {
    if (!roomRef || !isShortCode(normalizeRoomRef(roomRef))) return;
    const [perPlayer, perIp] = await this.redisClient.mget(
      `rl:room-code:p:${playerId}`,
      `rl:room-code:ip:${ip}`,
    );
    if (
      Number(perPlayer) >= FAILED_LOOKUPS_PER_PLAYER ||
      Number(perIp) >= FAILED_LOOKUPS_PER_IP
    ) {
      throw gameError('rate_limited', 'too many room code attempts');
    }
  }

  async chargeFailedLookup(playerId: string, ip: string, roomRef?: string) {
    if (!roomRef || !isShortCode(normalizeRoomRef(roomRef))) return;
    await Promise.all([
      this.bump(`rl:room-code:p:${playerId}`),
      this.bump(`rl:room-code:ip:${ip}`),
    ]);
  }

  private async bump(key: string, limit = Infinity) {
    const count = await this.redisClient.incr(key);
    if (count === 1)
      await this.redisClient.expire(key, RATE_LIMIT_WINDOW_SECONDS);
    if (count > limit) throw gameError('rate_limited', 'too many requests');
  }

  @Cron('*/10 * * * *')
  async removeInActiveRooms() {
    const now = Date.now();
    for await (const state of this.allRooms()) {
      if (now - state.lastActivity <= INACTIVITY_LIMIT_MS) continue;
      await this.locks.run(state.gameId, () => this.deleteRoom(state));
      this.logger.log(`Deleted inactive game room: ${state.gameId}`);
    }
  }

  async *allRooms(): AsyncGenerator<GameState> {
    let cursor = '0';
    do {
      const [next, keys] = await this.redisClient.scan(
        cursor,
        'MATCH',
        'game:*',
        'COUNT',
        200,
      );
      cursor = next;
      if (!keys.length) continue;

      for (const raw of await this.redisClient.mget(...keys)) {
        if (raw) yield JSON.parse(raw);
      }
    } while (cursor !== '0');
  }

  private async retireRoomCode(roomCode?: string) {
    if (!roomCode) return;
    await this.redisClient.set(
      `room-code:${roomCode}`,
      EXPIRED_ROOM_CODE,
      'EX',
      EXPIRED_CODE_TTL_SECONDS,
    );
  }

  // Short enough to read out to a friend. It is an alias, not the room id.
  private async reserveRoomCode(gameId: string): Promise<string> {
    for (let attempt = 0; attempt < 12; attempt++) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      // SET NX is atomic, so two creates cannot keep the same code.
      const reserved = await this.redisClient.set(
        `room-code:${code}`,
        gameId,
        'EX',
        30,
        'NX',
      );
      if (!reserved) continue;

      const legacyRoomTaken = await this.redisClient.exists(`game:${code}`);
      if (legacyRoomTaken) {
        await this.redisClient.del(`room-code:${code}`);
        continue;
      }

      return code;
    }

    throw gameError('internal', 'Could not allocate a room code.');
  }
}
