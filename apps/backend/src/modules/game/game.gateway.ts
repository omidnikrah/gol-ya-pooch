import type { IncomingMessage } from 'http';

import { WsValidationExceptionFilter } from '@gol-ya-pooch/backend/common/filters/ws-exception.filter';
import {
  Events,
  GameAck,
  GameState,
  GameSyncPayload,
  PublicGameState,
  SessionPayload,
  TeamNames,
} from '@gol-ya-pooch/shared';
import {
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
  UseFilters,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

import { ActionDTO } from './dto/action.dto';
import { CoinFlipDTO } from './dto/coin-flip.dto';
import { CreateGameRoomDTO } from './dto/create-game-room.dto';
import { GetRoomInfoDTO } from './dto/get-room-info.dto';
import { GuessObjectLocationDTO } from './dto/guess-object-location.dto';
import { JoinGameRoomDTO } from './dto/join-game-room.dto';
import { PlayerEmptyHandDTO } from './dto/player-empty-hand.dto';
import { PlayerFillHandDTO } from './dto/player-fill-hand.dto';
import { PlayerPlayingDTO } from './dto/player-playing.dto';
import { PresenceDTO } from './dto/presence.dto';
import { ReadyTeamDTO } from './dto/ready-team.dto';
import { RequestEmptyPlayDTO } from './dto/request-empty-play.dto';
import { SetObjectLocationDTO } from './dto/set-object-location.dto';
import {
  botOf,
  callEmptyHand,
  fillHand,
  findSeat,
  flipCoin,
  freeTeam,
  guess,
  isBot,
  isDuplicate,
  isMatchRunning,
  isPaused,
  isSpreadComplete,
  joinTeam,
  members,
  moveObject,
  readyPlayer,
  rememberAction,
  removePlayer,
  requestEmptyPlay,
  RoundResult,
  setConnected,
  startPlaying,
  voteRematch,
} from './game.rules';
import { GameService, normalizeRoomRef } from './game.service';
import { gameError } from '../../common/game-error';
import { resolveClientIp } from '../../common/utils/client-ip';

const RECONNECT_GRACE = 30_000;
const LOBBY_GRACE = 60_000;
const BOT_REQUEST_DELAY = 2000;
const BOT_GUESS_DELAY = 4000;
const BOT_GUESS_FALLBACK_DELAY = 20_000;
const BOT_SHUFFLE_DELAY = 1500;
const SPREAD_TIMEOUT = 60_000;
const SPREAD_ANIMATION = 10_000;

const ALLOWED_ORIGINS = new Set(
  (
    process.env.CORS_ORIGINS ??
    'https://gol-ya-pooch.apps.omid.toys,https://localhost,capacitor://localhost'
  ).split(','),
);

const TRUSTED_PROXIES = new Set(
  (process.env.TRUSTED_PROXY_IPS ?? '').split(',').filter(Boolean),
);

// Browsers always send Origin; native clients send none.
const isAllowedOrigin = (origin?: string) =>
  !origin ||
  ALLOWED_ORIGINS.has(origin) ||
  (process.env.NODE_ENV !== 'production' &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin));

const randomHand = () => (Math.random() < 0.5 ? 'left' : 'right');

const NO_CHANGE = Symbol('no-change');

interface RoomTimer {
  key: string;
  at: number;
  timer: NodeJS.Timeout;
}

@UsePipes(new ValidationPipe({ whitelist: true }))
@UseFilters(new WsValidationExceptionFilter())
@WebSocketGateway({
  cors: {
    origin: (
      origin: string | undefined,
      callback: (error: Error | null, success?: boolean) => void,
    ) => callback(null, isAllowedOrigin(origin)),
  },
  allowRequest: (
    req: IncomingMessage,
    callback: (error: string | null, success: boolean) => void,
  ) => callback(null, isAllowedOrigin(req.headers.origin)),
})
export class GameGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    OnApplicationBootstrap,
    OnModuleDestroy
{
  constructor(private readonly gameService: GameService) {}

  private readonly logger = new Logger(GameGateway.name);
  private readonly activeSockets = new Map<string, string>();
  private readonly timers = new Map<string, Map<string, RoomTimer>>();

  @WebSocketServer()
  server: Server;

  afterInit(server: Server) {
    server.use(async (socket, next) => {
      try {
        const ip = resolveClientIp(
          socket.handshake.address,
          socket.handshake.headers['x-forwarded-for'],
          TRUSTED_PROXIES,
        );
        const session = await this.gameService.resolveSession(
          socket.handshake.auth?.token,
          ip,
        );
        socket.data = { ...session, ip };
        next();
      } catch {
        next(new Error('rate_limited'));
      }
    });
  }

  // No socket survives a restart: hold every seat and restart the room timers.
  async onApplicationBootstrap() {
    for await (const { gameId } of this.gameService.allRooms()) {
      await this.room(gameId, async (state) => {
        const dropped = members(state).filter(
          ({ id }) => !isBot(id) && setConnected(state, id, false),
        );
        if (dropped.length) await this.commit(state);
        else this.syncTimers(state);
      }).catch(() => undefined);
    }
  }

  onModuleDestroy() {
    [...this.timers.keys()].forEach((gameId) => this.clearTimers(gameId));
  }

  async handleConnection(client: Socket) {
    const { playerId, token } = client.data;

    // One live socket per player: a resumed session replaces the stale one.
    const previous = this.activeSockets.get(playerId);
    this.activeSockets.set(playerId, client.id);
    if (previous && previous !== client.id) {
      this.server.sockets.sockets.get(previous)?.disconnect(true);
    }
    client.join(playerId);

    const gameId = await this.gameService.seatOf(playerId);
    client.emit(Events.SESSION, {
      playerId,
      token,
      gameId,
    } satisfies SessionPayload);
    if (!gameId) return;

    await this.room(gameId, async (state) => {
      if (!findSeat(state, playerId)) {
        await this.gameService.setSeat(playerId, null);
        return;
      }
      client.join(gameId);
      if (setConnected(state, playerId, true)) await this.commit(state);
      this.sync(playerId, state);
      this.broadcastState(state);
    }).catch(async (error) => {
      if (this.isGone(error)) await this.gameService.setSeat(playerId, null);
      else this.logger.error('Resuming a seat failed', error);
    });
  }

  async handleDisconnect(client: Socket) {
    const { playerId } = client.data;
    if (!playerId || this.activeSockets.get(playerId) !== client.id) return;
    this.activeSockets.delete(playerId);

    const gameId = await this.gameService.seatOf(playerId);
    if (!gameId) return;

    await this.room(gameId, async (state) => {
      if (!setConnected(state, playerId, false)) return;
      await this.commit(state);
      this.broadcastState(state);
    }).catch(() => undefined);
  }

  @SubscribeMessage(Events.PLAYER_PRESENCE)
  async handlePresence(
    @MessageBody() data: PresenceDTO,
    @ConnectedSocket() client: Socket,
  ): Promise<GameAck> {
    const { playerId } = client.data;
    const gameId = await this.gameService.seatOf(playerId);
    if (!gameId) return { ok: true };

    await this.room(gameId, async (state) => {
      if (data.away && !isMatchRunning(state)) return;
      if (!setConnected(state, playerId, !data.away)) return;
      await this.commit(state);
      this.broadcastState(state);
      if (!data.away) this.sync(playerId, state);
    });
    return { ok: true };
  }

  @SubscribeMessage(Events.CREATE_GAME_ROOM)
  async handleCreateGameRoom(
    @MessageBody() data: CreateGameRoomDTO,
    @ConnectedSocket() client: Socket,
  ): Promise<GameAck> {
    const state = await this.gameService.createGameRoomOnce(
      data.gameSize,
      client.data.playerId,
      data.actionId,
    );
    client.join(state.gameId);
    client.emit(Events.GAME_ROOM_CREATED, this.publicState(state));
    return { ok: true, revision: state.revision };
  }

  @SubscribeMessage(Events.CREATE_BOT_GAME_ROOM)
  async handleCreateBotGameRoom(
    @ConnectedSocket() client: Socket,
  ): Promise<GameAck> {
    const { gameId } = await this.gameService.createBotRoom();
    return this.joinRoom(client, gameId, 'teamA');
  }

  @SubscribeMessage(Events.JOIN_GAME_ROOM)
  async handleJoinGameRoom(
    @MessageBody() data: JoinGameRoomDTO,
    @ConnectedSocket() client: Socket,
  ): Promise<GameAck> {
    const { gameSize, gameId, team, playerName } = data;
    if (!gameId || !team) return this.quickJoin(client, gameSize, playerName);

    const roomId = await this.lookup(client, gameId);
    return this.joinRoom(client, roomId, team, playerName);
  }

  @SubscribeMessage(Events.GET_ROOM_INFO)
  async handleGetRoomInfo(
    @MessageBody() data: GetRoomInfoDTO,
    @ConnectedSocket() client: Socket,
  ): Promise<GameAck> {
    const state = await this.gameService.load(
      await this.lookup(client, data.gameId),
    );
    client.emit(Events.ROOM_INFO_FETCHED, this.publicState(state));
    return { ok: true, revision: state.revision };
  }

  @SubscribeMessage(Events.LEAVE_GAME_ROOM)
  async handleLeave(@ConnectedSocket() client: Socket): Promise<GameAck> {
    const { playerId } = client.data;
    const gameId = await this.gameService.seatOf(playerId);
    if (gameId) await this.leaveSeat(playerId, gameId);
    return { ok: true };
  }

  @SubscribeMessage(Events.GAME_REMATCH)
  handleRematch(
    @MessageBody() data: ActionDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      voteRematch(state, actor);
      return () => this.broadcastState(state);
    });
  }

  @SubscribeMessage(Events.PLAYER_READY)
  handleReadyPlayer(
    @MessageBody() data: ReadyTeamDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      const player = readyPlayer(state, actor);
      return () => {
        client.emit(Events.PLAYER_READY_CONFIRMED, player);
        this.broadcastState(state);
      };
    });
  }

  @SubscribeMessage(Events.GAME_COIN_FLIP)
  handleChooseStarterTeam(
    @MessageBody() data: CoinFlipDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      if (!flipCoin(state, actor)) {
        // Every phone asks for the flip; a late one may have missed the result.
        client.emit(Events.GAME_COIN_FLIP_RESULT, this.publicState(state));
        return NO_CHANGE;
      }
      return () => {
        this.sendObject(state);
        this.server
          .to(state.gameId)
          .emit(Events.GAME_COIN_FLIP_RESULT, this.publicState(state));
      };
    });
  }

  @SubscribeMessage(Events.CHANGE_OBJECT_LOCATION)
  handleChangeObjectLocation(
    @MessageBody() data: SetObjectLocationDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      moveObject(state, actor, data.playerId, data.hand);
      return () => this.sendObject(state);
    });
  }

  @SubscribeMessage(Events.PLAYER_PLAYING)
  handlePlayerPlaying(
    @MessageBody() data: PlayerPlayingDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      startPlaying(state, actor);
      if (botOf(state)) {
        this.schedule(state, 'bot-guess', BOT_GUESS_DELAY, true, (current) =>
          this.makeBotGuess(current),
        );
      }
      return () => {
        this.server.to(state.gameId).emit(Events.PLAYER_PLAYING, actor);
        this.broadcastState(state);
      };
    });
  }

  @SubscribeMessage(Events.GUESS_OBJECT_LOCATION)
  handleGuessObjectLocation(
    @MessageBody() data: GuessObjectLocationDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      const result = guess(state, actor, data.playerId, data.hand);
      return () => this.emitRoundResult(state, result);
    });
  }

  @SubscribeMessage(Events.REQUEST_EMPTY_PLAY)
  handleRequestEmptyPlay(
    @MessageBody() data: RequestEmptyPlayDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      try {
        requestEmptyPlay(state, actor, data.playerId);
      } catch (error) {
        if (this.errorType(error) === 'empty_plays_exhausted') {
          client.emit(Events.REACH_EMPTY_PLAYS_LIMIT, {
            type: 'empty_plays_exhausted',
            message: 'خالی بازی‌هاتون تموم شده.',
          });
        }
        throw error;
      }
      if (isBot(data.playerId)) {
        this.schedule(
          state,
          'bot-shuffle',
          BOT_SHUFFLE_DELAY,
          true,
          (current) => this.makeBotShuffle(current),
        );
      }
      return () => {
        this.server
          .to(state.gameId)
          .emit(Events.REQUEST_EMPTY_PLAY, data.playerId);
        this.broadcastState(state);
      };
    });
  }

  @SubscribeMessage(Events.PLAYER_FILL_HAND)
  handlePlayerFillHand(
    @MessageBody() data: PlayerFillHandDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      const filledHands = fillHand(state, actor, data.toPlayerId);
      return () => {
        this.server.to(state.gameId).emit(Events.PLAYER_FILL_HAND, {
          fromPlayerId: actor,
          toPlayerId: data.toPlayerId,
          direction: data.direction,
          filledHands,
        });
        this.broadcastState(state);
      };
    });
  }

  @SubscribeMessage(Events.REQUEST_EMPTY_HAND)
  handlePlayerEmptyHand(
    @MessageBody() data: PlayerEmptyHandDTO,
    @ConnectedSocket() client: Socket,
  ) {
    return this.act(client, data, (state, actor) => {
      const result = callEmptyHand(state, actor, data.playerId, data.hand);
      return () => {
        if (result) return this.emitRoundResult(state, result);
        this.server.to(state.gameId).emit(Events.PLAYER_EMPTY_HAND, {
          playerId: data.playerId,
          hand: data.hand,
        });
        this.broadcastState(state);
      };
    });
  }

  private async lookup(client: Socket, roomRef?: string) {
    const { playerId, ip } = client.data;
    await this.gameService.checkLookupBudget(playerId, ip, roomRef);
    try {
      return await this.gameService.resolveRoomId(roomRef);
    } catch (error) {
      await this.gameService.chargeFailedLookup(playerId, ip, roomRef);
      throw error;
    }
  }

  private quickJoin(
    client: Socket,
    gameSize: GameState['gameSize'],
    playerName?: string,
  ) {
    // Serialised per size so two players never open two half-empty rooms.
    return this.gameService.locks.run(`matchmaking:${gameSize}`, async () => {
      for (const gameId of await this.gameService.openRooms(gameSize)) {
        const joined = await this.joinRoom(
          client,
          gameId,
          'any',
          playerName,
        ).catch(() => null);
        if (joined) return joined;
        await this.gameService.closeRoom(gameSize, gameId);
      }
      const { gameId } = await this.gameService.createGameRoom(gameSize);
      return this.joinRoom(client, gameId, 'teamA', playerName);
    });
  }

  private async joinRoom(
    client: Socket,
    gameId: string,
    team: TeamNames | 'any',
    playerName?: string,
  ): Promise<GameAck | null> {
    const { playerId } = client.data;
    const currentGameId = await this.gameService.seatOf(playerId);
    if (currentGameId && currentGameId !== gameId) {
      await this.leaveSeat(playerId, currentGameId);
    }

    return this.room(gameId, async (state) => {
      if (findSeat(state, playerId)) {
        setConnected(state, playerId, true);
      } else {
        const teamName = team === 'any' ? freeTeam(state) : team;
        if (!teamName) return null;
        joinTeam(state, { id: playerId, name: playerName }, teamName);
      }
      await this.gameService.setSeat(playerId, gameId);
      await this.commit(state);

      const { player, team: playerTeam } = findSeat(state, playerId);
      const gameState = this.publicState(state);
      client.join(gameId);
      client.emit(Events.PLAYER_JOINED, { ...player, team: playerTeam });
      this.server.to(gameId).emit(Events.GAME_ROOM_JOINED, gameState);
      this.server.to(gameId).emit(Events.GAME_STATE_UPDATED, gameState);
      if (isMatchRunning(state)) this.sync(playerId, state);
      return { ok: true, revision: state.revision } as const;
    });
  }

  private leaveSeat(playerId: string, gameId: string) {
    return this.room(gameId, (state) =>
      this.removeFromRoom(state, playerId),
    ).catch(async (error) => {
      if (!this.isGone(error)) throw error;
      await this.gameService.setSeat(playerId, null);
    });
  }

  private async removeFromRoom(state: GameState, playerId: string) {
    const removed = removePlayer(state, playerId);
    await this.gameService.setSeat(playerId, null);
    this.clearTimer(state.gameId, `grace:${playerId}`);
    this.server.in(playerId).socketsLeave(state.gameId);
    if (!removed) return;

    const hasHumans = members(state).some((member) => !isBot(member.id));
    if (!hasHumans && (botOf(state) || state.phase !== 'waiting')) {
      await this.gameService.deleteRoom(state);
      this.clearTimers(state.gameId);
      return;
    }

    await this.commit(state);
    const gameState = this.publicState(state);
    if (removed.finished) {
      this.server.to(state.gameId).emit(Events.GAME_FINISHED, {
        data: removed.finished,
        isGuessCorrect: false,
      });
    }
    this.server
      .to(state.gameId)
      .emit(Events.PLAYER_LEFT, { playerId, gameState });
    this.server.to(state.gameId).emit(Events.GAME_STATE_UPDATED, gameState);
  }

  private room<T>(gameId: string, task: (state: GameState) => Promise<T>) {
    return this.gameService.locks.run(gameId, async () =>
      task(await this.gameService.load(gameId)),
    );
  }

  private async act(
    client: Socket,
    action: ActionDTO,
    mutate: (
      state: GameState,
      actor: string,
    ) => (() => void) | typeof NO_CHANGE,
  ): Promise<GameAck> {
    // The actor is always the connection's player, never a payload field.
    const actor: string = client.data.playerId;
    const gameId = await this.gameService.seatOf(actor);
    if (!gameId)
      throw gameError('not_in_room', 'you are not seated at a table');

    return this.room(gameId, async (state) => {
      try {
        if (!findSeat(state, actor)) {
          throw gameError('not_in_room', 'you are not seated at this table');
        }
        if (action.gameId && !this.isSameRoom(state, action.gameId)) {
          throw gameError('not_in_room', 'you are seated at another table');
        }
        if (isDuplicate(state, action)) {
          this.sync(actor, state);
          return { ok: true, revision: state.revision } as const;
        }
        const emit = mutate(state, actor);
        if (emit !== NO_CHANGE) {
          rememberAction(state, action.actionId);
          await this.commit(state);
          emit();
        }
        return { ok: true, revision: state.revision } as const;
      } catch (error) {
        if (error instanceof WsException) {
          const fresh = await this.gameService.load(gameId).catch(() => null);
          if (fresh && findSeat(fresh, actor)) this.sync(actor, fresh);
        }
        throw error;
      }
    });
  }

  private async commit(state: GameState) {
    this.syncTimers(state);
    await this.gameService.save(state);
  }

  private isSameRoom(state: GameState, roomRef: string) {
    const ref = normalizeRoomRef(roomRef);
    return ref === state.gameId || ref === state.roomCode;
  }

  private errorType(error: unknown) {
    return error instanceof WsException
      ? (error.getError() as { type?: string }).type
      : undefined;
  }

  private isGone(error: unknown) {
    return ['game_not_found', 'game_expired'].includes(this.errorType(error));
  }

  private publicState(state: GameState): PublicGameState {
    return this.gameService.toPublic(state, this.deadlineOf(state));
  }

  private broadcastState(state: GameState) {
    this.server
      .to(state.gameId)
      .emit(Events.GAME_STATE_UPDATED, this.publicState(state));
  }

  private sendObject({ objectLocation }: GameState) {
    if (!objectLocation) return;
    this.server
      .to(objectLocation.playerId)
      .emit(Events.PLAYER_RECEIVE_OBJECT, objectLocation);
  }

  private sync(playerId: string, state: GameState) {
    const seat = findSeat(state, playerId);
    const holdsObject =
      isMatchRunning(state) && state.objectLocation?.playerId === playerId;
    this.server.to(playerId).emit(Events.GAME_SYNC, {
      gameState: this.publicState(state),
      player: seat && {
        ...seat.player,
        team: seat.team,
        objectLocation: holdsObject ? state.objectLocation : null,
      },
    } satisfies GameSyncPayload);
  }

  private emitRoundResult(state: GameState, result: RoundResult) {
    if (result.finished) {
      this.server.to(state.gameId).emit(Events.GAME_FINISHED, {
        data: result.finished,
        isGuessCorrect: result.isGuessCorrect,
      });
      this.broadcastState(state);
      return;
    }

    this.server.to(state.gameId).emit(Events.GUESS_LOCATION_RESULT, {
      gameState: this.publicState(state),
      isGuessCorrect: result.isGuessCorrect,
      isFromEmptyHand: result.isFromEmptyHand,
      oldObjectLocation: result.oldObjectLocation,
    });
    this.sendObject(state);
  }

  private syncTimers(state: GameState) {
    const { gameId } = state;
    const isRunning = isMatchRunning(state);

    members(state)
      .filter((member) => !isBot(member.id))
      .forEach((member) => {
        const name = `grace:${member.id}`;
        // A bot match just waits for the player; it never ends on its own.
        if (member.isConnected !== false || (isRunning && botOf(state))) {
          this.clearTimer(gameId, name);
          return;
        }
        this.schedule(
          state,
          name,
          isRunning ? RECONNECT_GRACE : LOBBY_GRACE,
          false,
          (current) => this.expireGrace(current, member.id),
          `${isRunning}`,
        );
      });

    if (!isRunning || isPaused(state)) {
      ['spread', 'spread-done', 'bot-turn', 'bot-guess', 'bot-shuffle'].forEach(
        (name) => this.clearTimer(gameId, name),
      );
      return;
    }

    const startsIn = Math.max(0, (state.roundStartsAt ?? 0) - Date.now());

    if (state.phase === 'spreading') {
      this.schedule(
        state,
        'spread',
        startsIn + SPREAD_TIMEOUT,
        false,
        (current) => this.endSpreading(current),
      );
      if (isSpreadComplete(state)) {
        this.schedule(
          state,
          'spread-done',
          SPREAD_ANIMATION,
          false,
          (current) => this.endSpreading(current),
        );
      }
    } else {
      this.clearTimer(gameId, 'spread');
      this.clearTimer(gameId, 'spread-done');
    }

    const bot = botOf(state);
    if (
      state.phase !== 'playing' ||
      !bot ||
      findSeat(state, bot.id).team === state.currentTurn
    ) {
      this.clearTimer(gameId, 'bot-turn');
      this.clearTimer(gameId, 'bot-guess');
      return;
    }

    // The bot is the only guesser, so a spent empty play means it already asked.
    if (state.emptyPlays < state.gameSize / 2) {
      this.schedule(
        state,
        'bot-guess',
        BOT_GUESS_FALLBACK_DELAY,
        false,
        (current) => this.makeBotGuess(current),
      );
    } else {
      this.schedule(
        state,
        'bot-turn',
        startsIn + BOT_REQUEST_DELAY,
        false,
        (current) => this.makeBotRequest(current),
      );
    }
  }

  private schedule(
    state: GameState,
    name: string,
    delay: number,
    replace: boolean,
    task: (state: GameState) => Promise<void>,
    variant = '',
  ) {
    // A timer only acts on the match and round it was set for.
    const key = `${state.matchId}:${state.round}:${variant}`;
    const roomTimers = this.timers.get(state.gameId) ?? new Map();
    this.timers.set(state.gameId, roomTimers);

    const existing = roomTimers.get(name);
    if (existing?.key === key && !replace) return;
    if (existing) clearTimeout(existing.timer);

    const timer = setTimeout(() => {
      if (roomTimers.get(name)?.timer === timer) {
        this.clearTimer(state.gameId, name);
      }
      this.room(state.gameId, async (current) => {
        if (`${current.matchId}:${current.round}:${variant}` === key) {
          await task(current);
        }
      }).catch((error) => {
        if (!this.isGone(error)) this.logger.error(`${name} failed`, error);
      });
    }, delay);
    roomTimers.set(name, { key, at: Date.now() + delay, timer });
  }

  private clearTimer(gameId: string, name: string) {
    const roomTimers = this.timers.get(gameId);
    if (!roomTimers) return;
    clearTimeout(roomTimers.get(name)?.timer);
    roomTimers.delete(name);
    if (!roomTimers.size) this.timers.delete(gameId);
  }

  private clearTimers(gameId: string) {
    this.timers.get(gameId)?.forEach(({ timer }) => clearTimeout(timer));
    this.timers.delete(gameId);
  }

  private deadlineOf(state: GameState): PublicGameState['deadline'] {
    const roomTimers = this.timers.get(state.gameId);
    if (!roomTimers) return null;
    const endsIn = (timer?: RoomTimer) =>
      timer ? Math.max(0, timer.at - Date.now()) : null;

    if (isPaused(state)) {
      const graces = [...roomTimers.entries()]
        .filter(([name]) => name.startsWith('grace:'))
        .map(([, timer]) => endsIn(timer));
      return graces.length
        ? { type: 'reconnect', endsInMs: Math.min(...graces) }
        : null;
    }

    const botGuess = endsIn(roomTimers.get('bot-guess'));
    if (botGuess !== null) return { type: 'bot_guess', endsInMs: botGuess };

    const spread = endsIn(
      roomTimers.get('spread-done') ?? roomTimers.get('spread'),
    );
    if (spread !== null && state.phase === 'spreading') {
      return { type: 'spread', endsInMs: spread };
    }
    return null;
  }

  private async expireGrace(state: GameState, playerId: string) {
    if (findSeat(state, playerId)?.player.isConnected !== false) return;
    await this.removeFromRoom(state, playerId);
  }

  private async endSpreading(state: GameState) {
    if (state.phase !== 'spreading' || isPaused(state)) return;
    state.phase = 'playing';
    await this.commit(state);
    this.broadcastState(state);
  }

  // The bot only targets the one seat it can see, never the hidden gol.
  private botTarget(state: GameState) {
    return state.teams[state.currentTurn].members[0]?.id;
  }

  private async makeBotRequest(state: GameState) {
    const bot = botOf(state);
    if (!bot || state.phase !== 'playing' || isPaused(state)) return;
    const target = this.botTarget(state);
    requestEmptyPlay(state, bot.id, target);
    await this.commit(state);
    this.server.to(state.gameId).emit(Events.REQUEST_EMPTY_PLAY, target);
    this.broadcastState(state);
  }

  private async makeBotGuess(state: GameState) {
    const bot = botOf(state);
    if (!bot || state.phase !== 'playing' || isPaused(state)) return;
    const result = guess(state, bot.id, this.botTarget(state), randomHand());
    await this.commit(state);
    this.emitRoundResult(state, result);
  }

  private async makeBotShuffle(state: GameState) {
    const bot = botOf(state);
    if (!bot || state.pendingEmptyPlay !== bot.id || isPaused(state)) return;
    const holdsObject = state.objectLocation?.playerId === bot.id;
    startPlaying(state, bot.id);
    if (holdsObject) moveObject(state, bot.id, bot.id, randomHand());
    await this.commit(state);
    this.server.to(state.gameId).emit(Events.PLAYER_PLAYING, bot.id);
    this.broadcastState(state);
  }
}
