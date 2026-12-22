// QA probe: drives independent Socket.IO clients against a backend to check
// multiplayer rules, authority and resilience. Never point it at production.
// Usage: node docs/qa/tools/ws-probe.mjs http://localhost:3100 > out.json
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { io } = require('socket.io-client');

const URL = process.argv[2] || 'http://localhost:3100';
if (/apps\.omid\.toys/.test(URL)) throw new Error('refusing to probe production');

const E = {
  CREATE: 'game:room:create',
  CREATE_BOT: 'game:room:createWithBot',
  CREATED: 'game:room:created',
  JOIN: 'game:room:join',
  JOINED_ROOM: 'game:room:joined',
  FLIP: 'game:room:coinFlip',
  FLIP_RESULT: 'game:room:coinFlipResult',
  FINISHED: 'game:room:finished',
  INFO: 'game:room:getInfo',
  INFO_OK: 'game:room:infoFetched',
  STATE: 'game:room:stateUpdated',
  MOVE: 'game:object:changeLocation',
  GUESS: 'game:object:guessLocation',
  GUESS_RESULT: 'game:object:guessResult',
  EMPTY_HAND: 'game:opponent:requestEmptyHand',
  EMPTY_PLAY: 'game:opponent:requestEmptyPlay',
  EMPTY_LIMIT: 'game:team:reachEmptyPlaysLimit',
  PLAYER_JOINED: 'game:player:joined',
  PLAYER_LEFT: 'game:player:left',
  READY: 'game:player:ready',
  READY_OK: 'game:player:readyConfirmed',
  PLAYING: 'game:player:playing',
  RECEIVE: 'game:player:receiveObject',
  EXC: 'exception',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const client = (name) =>
  new Promise((resolve, reject) => {
    const socket = io(URL, { transports: ['websocket'], forceNew: true, reconnection: false });
    const log = [];
    socket.onAny((event, payload) => log.push({ t: Date.now(), event, payload }));
    const c = {
      name,
      socket,
      log,
      get id() {
        return socket.id;
      },
      emit: (ev, data) => socket.emit(ev, data),
      wait: (event, pred = () => true, timeout = 4000) =>
        new Promise((res, rej) => {
          const start = log.length;
          const check = () => {
            for (let i = start; i < log.length; i++) {
              if (log[i].event === event && pred(log[i].payload)) return log[i].payload;
            }
            return undefined;
          };
          const iv = setInterval(() => {
            const hit = check();
            if (hit !== undefined) {
              clearInterval(iv);
              clearTimeout(to);
              res(hit);
            }
          }, 10);
          const to = setTimeout(() => {
            clearInterval(iv);
            rej(new Error(`${name}: timeout waiting for ${event}`));
          }, timeout);
        }),
      count: (event) => log.filter((l) => l.event === event).length,
      last: (event) => [...log].reverse().find((l) => l.event === event)?.payload,
      close: () => socket.close(),
    };
    socket.on('connect', () => resolve(c));
    socket.on('connect_error', reject);
  });

// Create a 2..6 seat table and seat the given clients, alternating teams.
const seat = async (size, clients, { byCode = true } = {}) => {
  const [host] = clients;
  host.emit(E.CREATE, { gameSize: size });
  const room = await host.wait(E.CREATED);
  for (let i = 0; i < clients.length; i++) {
    const c = clients[i];
    const team = i % 2 === 0 ? 'teamA' : 'teamB';
    c.emit(E.JOIN, { gameId: i > 0 && byCode ? room.roomCode : room.gameId, gameSize: size, team });
    c.player = await c.wait(E.PLAYER_JOINED);
  }
  return room;
};

const readyAll = async (room, clients) => {
  for (const c of clients) {
    c.emit(E.READY, { gameId: room.gameId, playerId: c.id, team: c.player.team });
    await c.wait(E.READY_OK);
  }
};

const flip = async (room, clients) => {
  // Every real client asks for the flip at once.
  clients.forEach((c) => c.emit(E.FLIP, { gameId: room.gameId }));
  const state = await clients[0].wait(E.FLIP_RESULT);
  await sleep(150);
  const holder = clients.find((c) => c.id === state.gameMaster);
  const obj = holder ? holder.last(E.RECEIVE) : undefined;
  return { state, holder, obj };
};

const startDuel = async () => {
  const a = await client('A');
  const b = await client('B');
  const room = await seat(2, [a, b]);
  await readyAll(room, [a, b]);
  const { state, holder, obj } = await flip(room, [a, b]);
  return { a, b, room, state, holder, obj };
};

const nextGuess = (clients, finishedOrResult) => finishedOrResult;

const results = [];
const record = (id, title, status, details) => {
  results.push({ id, title, status, details });
  process.stderr.write(`${status.padEnd(5)} ${id} ${title}\n`);
};

const guessAndWait = async (guesser, watchers, payload) => {
  const marks = watchers.map((w) => w.log.length);
  guesser.emit(E.GUESS, payload);
  await sleep(400);
  return watchers.map((w, i) => w.log.slice(marks[i]).filter((l) => [E.GUESS_RESULT, E.FINISHED, E.EXC].includes(l.event)));
};

const scenarios = {
  // Full legitimate match between two independent clients.
  async fullMatch() {
    const { a, b, room, state } = await startDuel();
    let turn = state.currentTurn;
    let holderObj = [a, b].find((c) => c.id === state.gameMaster).last(E.RECEIVE);
    const both = [a, b];
    let rounds = 0;
    let expected = { teamA: 0, teamB: 0 };
    let finished;
    const divergences = [];
    while (!finished && rounds < 40) {
      rounds++;
      const guesser = both.find((c) => c.player.team !== turn);
      const right = Math.random() < 0.5;
      const hand = right ? holderObj.hand : holderObj.hand === 'left' ? 'right' : 'left';
      if (right) turn = turn === 'teamA' ? 'teamB' : 'teamA';
      expected[turn] += 1;
      const got = await guessAndWait(guesser, both, { gameId: room.gameId, playerId: holderObj.playerId, hand });
      const [ga, gb] = got.map((g) => g[0]);
      if (JSON.stringify(ga?.payload) !== JSON.stringify(gb?.payload)) divergences.push({ rounds, ga, gb });
      if (ga?.event === E.FINISHED) {
        finished = ga.payload;
        break;
      }
      const s = ga.payload.gameState;
      if (s.scores.teamA !== expected.teamA || s.scores.teamB !== expected.teamB || s.currentTurn !== turn)
        divergences.push({ rounds, expected, got: s.scores, turn: s.currentTurn });
      const newHolder = both.find((c) => c.id === s.gameMaster);
      await sleep(100);
      holderObj = newHolder.last(E.RECEIVE);
    }
    const ok = finished && divergences.length === 0 && Math.max(finished.data.finalScores.teamA, finished.data.finalScores.teamB) === 9;
    record('WS-001', 'Full 2-player match, both clients converge, scores match rules', ok ? 'PASS' : 'FAIL', { rounds, expected, finished, divergences: divergences.slice(0, 5) });
    a.close();
    b.close();
  },

  // A socket that is not at the table guesses for the room.
  async outsiderGuess() {
    const { a, b, room, state } = await startDuel();
    const x = await client('X');
    const before = state.scores;
    const marks = a.log.length;
    x.emit(E.GUESS, { gameId: room.gameId, playerId: state.gameMaster, hand: 'left' });
    await sleep(400);
    const res = a.log.slice(marks).find((l) => l.event === E.GUESS_RESULT);
    record('WS-002', 'Socket that is not in the room can guess and change the score', res ? 'FAIL' : 'PASS', {
      before,
      after: res?.payload.gameState.scores,
      round: res?.payload.gameState.round,
    });
    [a, b, x].forEach((c) => c.close());
  },

  // The hiding side guesses its own gol, out of turn.
  async outOfTurnGuess() {
    const { a, b, room, state, holder, obj } = await startDuel();
    const marks = a.log.length;
    holder.emit(E.GUESS, { gameId: room.gameId, playerId: obj.playerId, hand: obj.hand === 'left' ? 'right' : 'left' });
    await sleep(400);
    const res = a.log.slice(marks).find((l) => l.event === E.GUESS_RESULT);
    record('WS-003', 'Hiding player can "guess" out of turn and score for its own team', res ? 'FAIL' : 'PASS', {
      turn: state.currentTurn,
      after: res?.payload.gameState.scores,
    });
    [a, b].forEach((c) => c.close());
  },

  // The guesser moves the gol itself, then guesses it.
  async moveThenGuess() {
    let wins = 0;
    const { a, b, room, state } = await startDuel();
    const guesser = [a, b].find((c) => c.player.team !== state.currentTurn);
    let finished;
    for (let i = 0; i < 12 && !finished; i++) {
      const s = a.last(E.GUESS_RESULT)?.gameState ?? state;
      const g = [a, b].find((c) => c.player.team !== s.currentTurn);
      if (g !== guesser) {
        // Our turn to hide: hand the gol to a player that does not exist so nobody can find it.
        const other = [a, b].find((c) => c !== guesser);
        guesser.emit(E.MOVE, { gameId: room.gameId, playerId: 'nobody', hand: 'left' });
        await sleep(100);
        const r = await guessAndWait(other, [a], { gameId: room.gameId, playerId: s.gameMaster, hand: 'left' });
        finished = r[0].find((l) => l.event === E.FINISHED);
        continue;
      }
      guesser.emit(E.MOVE, { gameId: room.gameId, playerId: s.gameMaster, hand: 'right' });
      await sleep(100);
      const r = await guessAndWait(guesser, [a], { gameId: room.gameId, playerId: s.gameMaster, hand: 'right' });
      const hit = r[0][0];
      if (hit?.event === E.FINISHED) finished = hit;
      else if (hit?.payload.isGuessCorrect) wins++;
    }
    record('WS-004', 'Client can move the hidden gol (own or opponent turn) and always win', wins > 0 || finished ? 'FAIL' : 'PASS', {
      correctGuessesForced: wins,
      finished: finished?.payload,
    });
    [a, b].forEach((c) => c.close());
  },

  // Same guess sent twice in one frame (double tap / retry).
  async duplicateGuess() {
    const { a, b, room, state, obj } = await startDuel();
    const guesser = [a, b].find((c) => c.player.team !== state.currentTurn);
    const marks = a.log.length;
    const p = { gameId: room.gameId, playerId: obj.playerId, hand: obj.hand === 'left' ? 'right' : 'left' };
    guesser.emit(E.GUESS, p);
    guesser.emit(E.GUESS, p);
    await sleep(600);
    const res = a.log.slice(marks).filter((l) => l.event === E.GUESS_RESULT);
    const last = res.at(-1)?.payload.gameState;
    record('WS-005', 'Duplicate guess in the same round is processed twice', res.length > 1 ? 'FAIL' : 'PASS', {
      resultsReceived: res.length,
      scores: last?.scores,
      round: last?.round,
    });
    [a, b].forEach((c) => c.close());
  },

  // Keep guessing after GAME_FINISHED.
  async afterFinish() {
    const { a, b, room, state } = await startDuel();
    const guesser = [a, b].find((c) => c.player.team !== state.currentTurn);
    let finishedAt;
    for (let i = 0; i < 25; i++) {
      const g = await guessAndWait(guesser, [a], { gameId: room.gameId, playerId: 'nobody', hand: 'left' });
      if (!finishedAt && g[0].some((l) => l.event === E.FINISHED)) finishedAt = i;
    }
    b.emit(E.INFO, { gameId: room.gameId });
    const info = await b.wait(E.INFO_OK);
    record('WS-006', 'Room keeps accepting guesses and scoring after the match finished', info.scores.teamA > 9 || info.scores.teamB > 9 ? 'FAIL' : 'PASS', {
      finishedAfterGuess: finishedAt,
      scoresAfter25Guesses: info.scores,
      gameFinishedEvents: a.count(E.FINISHED),
    });
    [a, b].forEach((c) => c.close());
  },

  // Join a 2-seat table claiming a 6-seat game size.
  async overfill() {
    const a = await client('A');
    const b = await client('B');
    const c = await client('C');
    const room = await seat(2, [a, b]);
    c.emit(E.JOIN, { gameId: room.gameId, gameSize: 6, team: 'teamA' });
    const joined = await c.wait(E.PLAYER_JOINED, () => true, 1500).catch(() => null);
    c.emit(E.INFO, { gameId: room.gameId });
    const info = await c.wait(E.INFO_OK);
    record('WS-007', 'Client-supplied gameSize lets a 3rd player into a 2-player table', joined ? 'FAIL' : 'PASS', {
      teamA: info.teamA ?? info.teams.teamA.members.length,
      teamB: info.teams.teamB.members.length,
      gameSize: info.gameSize,
    });
    [a, b, c].forEach((x) => x.close());
  },

  // Same socket joins twice.
  async doubleJoin() {
    const a = await client('A');
    a.emit(E.CREATE, { gameSize: 4 });
    const room = await a.wait(E.CREATED);
    a.emit(E.JOIN, { gameId: room.gameId, gameSize: 4, team: 'teamA' });
    a.emit(E.JOIN, { gameId: room.gameId, gameSize: 4, team: 'teamB' });
    await sleep(500);
    a.emit(E.INFO, { gameId: room.gameId });
    const info = await a.wait(E.INFO_OK);
    const all = [...info.teams.teamA.members, ...info.teams.teamB.members].filter((m) => m.id === a.id);
    record('WS-008', 'Same player can take two seats (duplicate/ghost player)', all.length > 1 ? 'FAIL' : 'PASS', {
      seatsHeldBySameSocket: all.length,
      teams: info.teams,
    });
    a.close();
  },

  // Join a match that has already started.
  async joinStarted() {
    const { a, b, room } = await startDuel();
    const c = await client('C');
    c.emit(E.JOIN, { gameId: room.gameId, gameSize: 4, team: 'teamA' });
    const joined = await c.wait(E.PLAYER_JOINED, () => true, 1500).catch(() => null);
    record('WS-009', 'Player can join a table after the match started', joined ? 'FAIL' : 'PASS', { joined: !!joined });
    [a, b, c].forEach((x) => x.close());
  },

  // Bad team and hand values.
  async badInputs() {
    const a = await client('A');
    a.emit(E.CREATE, { gameSize: 2 });
    const room = await a.wait(E.CREATED);
    a.emit(E.JOIN, { gameId: room.gameId, gameSize: 2, team: 'teamC' });
    const exc = await a.wait(E.EXC, () => true, 1500).catch(() => null);
    const { a: p, b: q, room: r2, state, obj } = await startDuel();
    const g = [p, q].find((c) => c.player.team !== state.currentTurn);
    const res = await guessAndWait(g, [p], { gameId: r2.gameId, playerId: obj.playerId, hand: 'middle' });
    record('WS-010', 'Unvalidated team/hand values: unknown team errors, "middle" hand is accepted and scores', res[0].some((l) => l.event === E.GUESS_RESULT) ? 'FAIL' : 'PASS', {
      unknownTeamResponse: exc,
      middleHand: res[0][0],
    });
    [a, p, q].forEach((x) => x.close());
  },

  // Guess before the coin flip, when no gol exists yet.
  async guessBeforeFlip() {
    const a = await client('A');
    const b = await client('B');
    const room = await seat(2, [a, b]);
    b.emit(E.GUESS, { gameId: room.gameId, playerId: a.id, hand: 'left' });
    const exc = await b.wait(E.EXC, () => true, 1500).catch(() => null);
    const healthy = await fetch(URL + '/api').then((r) => r.ok).catch(() => false);
    record('WS-011', 'Guess before the coin flip throws an unhandled server error', exc && /Internal/i.test(JSON.stringify(exc)) ? 'FAIL' : 'PASS', {
      response: exc,
      serverStillUp: healthy,
    });
    [a, b].forEach((x) => x.close());
  },

  // Team B is not ready, coin flip still runs.
  async readyCheck() {
    const a = await client('A');
    const b = await client('B');
    const room = await seat(2, [a, b]);
    a.emit(E.READY, { gameId: room.gameId, playerId: a.id, team: 'teamA' });
    await a.wait(E.READY_OK);
    a.emit(E.FLIP, { gameId: room.gameId });
    const flipped = await a.wait(E.FLIP_RESULT, () => true, 1500).catch(() => null);
    record('WS-012', 'Coin flip starts the match while team B is not ready (areTeamsReady checks team A twice)', flipped ? 'FAIL' : 'PASS', {
      flipped: !!flipped,
      teamB: flipped?.teams.teamB.members,
    });
    [a, b].forEach((x) => x.close());
  },

  // Ready another player.
  async readyOther() {
    const a = await client('A');
    const b = await client('B');
    const room = await seat(2, [a, b]);
    a.emit(E.READY, { gameId: room.gameId, playerId: b.id, team: 'teamB' });
    await sleep(400);
    a.emit(E.INFO, { gameId: room.gameId });
    const info = await a.wait(E.INFO_OK);
    record('WS-013', 'A player can mark another player ready (no identity check)', info.teams.teamB.members[0].isReady ? 'FAIL' : 'PASS', {
      teamB: info.teams.teamB.members,
    });
    [a, b].forEach((x) => x.close());
  },

  // Disconnect mid-match: the seat is dropped, the table is left behind.
  async disconnectMidMatch() {
    const { a, b, room, state, holder } = await startDuel();
    const other = holder === a ? b : a;
    holder.close();
    await sleep(500);
    const left = other.last(E.PLAYER_LEFT);
    const marks = other.log.length;
    // The remaining player keeps playing: guess against the departed holder.
    other.emit(E.GUESS, { gameId: room.gameId, playerId: state.gameMaster, hand: 'left' });
    await sleep(500);
    const after = other.log.slice(marks).map((l) => ({ event: l.event, payload: l.payload }));
    // Reconnect = new socket id: try to take the seat back.
    const back = await client('A2');
    back.emit(E.JOIN, { gameId: room.gameId, gameSize: 2, team: holder.player.team });
    const rejoined = await back.wait(E.PLAYER_JOINED, () => true, 1500).catch(() => null);
    back.emit(E.INFO, { gameId: room.gameId });
    const info = await back.wait(E.INFO_OK);
    record('WS-014', 'Disconnect mid-match removes the seat; reconnect cannot resume, room limps on', 'FAIL', {
      playerLeftEvent: !!left,
      remainingPlayerGuessAfterLeave: after,
      rejoinedAsNewPlayer: !!rejoined,
      stateAfter: { currentTurn: info.currentTurn, scores: info.scores, teams: info.teams },
    });
    [other, back].forEach((x) => x.close());
  },

  // Both clients flip at once: exactly one result.
  async flipRace() {
    const { a, b } = await startDuel();
    await sleep(300);
    record('WS-015', 'Simultaneous coin-flip requests produce one start', a.count(E.FLIP_RESULT) === 1 && b.count(E.FLIP_RESULT) === 1 ? 'PASS' : 'FAIL', {
      flipResultsA: a.count(E.FLIP_RESULT),
      flipResultsB: b.count(E.FLIP_RESULT),
      exceptionsB: b.log.filter((l) => l.event === E.EXC).map((l) => l.payload),
    });
    [a, b].forEach((x) => x.close());
  },

  // Short code resolution with Persian, Arabic and Latin digits.
  async roomCodes() {
    const a = await client('A');
    a.emit(E.CREATE, { gameSize: 2 });
    const room = await a.wait(E.CREATED);
    const fa = room.roomCode.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
    const ar = room.roomCode.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
    const out = {};
    for (const [k, code] of Object.entries({ latin: room.roomCode, persian: fa, arabic: ar, spaced: ` ${room.roomCode} ` })) {
      const c = await client(k);
      c.emit(E.INFO, { gameId: code });
      const r = await Promise.race([c.wait(E.INFO_OK), c.wait(E.EXC)]).catch((e) => ({ error: e.message }));
      out[k] = r.gameId === room.gameId ? 'resolved' : r;
      c.close();
    }
    const c = await client('missing');
    c.emit(E.INFO, { gameId: room.roomCode === '000000' ? '000001' : '000000' });
    out.unknown = await c.wait(E.EXC).catch((e) => e.message);
    c.close();
    const ok = /^\d{6}$/.test(room.roomCode) && ['latin', 'persian', 'arabic', 'spaced'].every((k) => out[k] === 'resolved');
    record('WS-016', 'Six-digit room code is issued and resolves from Latin/Persian/Arabic digits', ok ? 'PASS' : 'FAIL', { roomCode: room.roomCode, gameIdIsUuid: /^[0-9a-f-]{36}$/.test(room.gameId), out });
    a.close();
  },

  // Rate limiter key is the IP: other users on the same IP get locked out.
  async rateLimitShared() {
    const attacker = await client('attacker');
    for (let i = 0; i < 41; i++) attacker.emit(E.INFO, { gameId: String(100000 + i) });
    await sleep(500);
    const host = await client('host');
    host.emit(E.CREATE, { gameSize: 2 });
    const room = await host.wait(E.CREATED);
    const friend = await client('friend');
    friend.emit(E.INFO, { gameId: room.roomCode });
    const r = await Promise.race([friend.wait(E.INFO_OK), friend.wait(E.EXC)]);
    record('WS-017', 'Room-code rate limit is shared by every socket from one IP (proxy/CGNAT lockout)', r.type === 'rate_limited' ? 'FAIL' : 'PASS', { friendResult: r });
    [attacker, host, friend].forEach((x) => x.close());
  },

  // What the guessing side receives: never the live gol location.
  async hiddenInfo() {
    const { a, b, room, state, holder } = await startDuel();
    const guesser = holder === a ? b : a;
    await sleep(300);
    const leaked = guesser.log.filter((l) => JSON.stringify(l.payload ?? '').includes('objectLocation') && l.event !== E.GUESS_RESULT);
    const received = guesser.log.filter((l) => l.event === E.RECEIVE);
    record('WS-018', 'Guessing client never receives the live gol location', leaked.length || received.length ? 'FAIL' : 'PASS', {
      eventsSeenByGuesser: [...new Set(guesser.log.map((l) => l.event))],
      leaked,
    });
    [a, b].forEach((x) => x.close());
  },

  // Empty-play budget is spent by anyone, including the side that hides.
  async emptyPlayAbuse() {
    const { a, b, room, state, holder } = await startDuel();
    const outsider = await client('X');
    outsider.emit(E.EMPTY_PLAY, { gameId: room.gameId, playerId: holder.id });
    await sleep(300);
    const marks = a.log.length;
    const guesser = holder === a ? b : a;
    guesser.emit(E.EMPTY_PLAY, { gameId: room.gameId, playerId: holder.id });
    await sleep(300);
    const limit = a.log.slice(marks).find((l) => l.event === E.EMPTY_LIMIT);
    record('WS-019', 'Outsider can spend a team\'s "empty play" budget', limit ? 'FAIL' : 'PASS', { guesserGotLimitMessage: limit?.payload });
    [a, b, outsider].forEach((x) => x.close());
  },

  // Two different players join at the same moment.
  async concurrentJoin() {
    let lost = 0;
    const runs = 20;
    for (let i = 0; i < runs; i++) {
      const a = await client('A');
      const b = await client('B');
      a.emit(E.CREATE, { gameSize: 4 });
      const room = await a.wait(E.CREATED);
      a.emit(E.JOIN, { gameId: room.gameId, gameSize: 4, team: 'teamA' });
      b.emit(E.JOIN, { gameId: room.gameId, gameSize: 4, team: 'teamB' });
      await Promise.all([a.wait(E.PLAYER_JOINED), b.wait(E.PLAYER_JOINED)]);
      a.emit(E.INFO, { gameId: room.gameId });
      const info = await a.wait(E.INFO_OK);
      if (info.teams.teamA.members.length + info.teams.teamB.members.length < 2) lost++;
      a.close();
      b.close();
    }
    record('WS-021', 'Concurrent joins overwrite each other (lost update, both clients told they joined)', lost ? 'FAIL' : 'PASS', { runs, runsWithLostPlayer: lost });
  },

  // Everyone ready, but a guess lands before the flip created a gol.
  async guessReadyNoFlip() {
    const a = await client('A');
    const b = await client('B');
    const room = await seat(2, [a, b]);
    await readyAll(room, [a, b]);
    b.emit(E.GUESS, { gameId: room.gameId, playerId: a.id, hand: 'left' });
    const exc = await b.wait(E.EXC, () => true, 1500).catch(() => null);
    record('WS-022', 'Guess with no gol yet raises an internal server error', exc && /Internal/i.test(JSON.stringify(exc)) ? 'FAIL' : 'PASS', { response: exc });
    [a, b].forEach((x) => x.close());
  },

  // Both players tap ready in the same instant.
  async simultaneousReady() {
    let stuck = 0;
    const runs = 20;
    for (let i = 0; i < runs; i++) {
      const a = await client('A');
      const b = await client('B');
      const room = await seat(2, [a, b], { byCode: false });
      a.emit(E.READY, { gameId: room.gameId, playerId: a.id, team: 'teamA' });
      b.emit(E.READY, { gameId: room.gameId, playerId: b.id, team: 'teamB' });
      await Promise.all([a.wait(E.READY_OK), b.wait(E.READY_OK)]);
      await sleep(150);
      a.emit(E.INFO, { gameId: room.gameId });
      const info = await a.wait(E.INFO_OK);
      const all = [...info.teams.teamA.members, ...info.teams.teamB.members];
      if (!all.every((m) => m.isReady)) stuck++;
      a.close();
      b.close();
    }
    record('WS-023', 'Both players ready at once: one ready flag is lost, both were told "ready confirmed"', stuck ? 'FAIL' : 'PASS', { runs, runsWithLostReady: stuck });
  },

  // Full bot match driven by a scripted human.
  async botMatch() {
    const h = await client('H');
    const joined = Promise.all([h.wait(E.PLAYER_JOINED), h.wait(E.JOINED_ROOM)]);
    h.emit(E.CREATE_BOT, {});
    const [player, room] = await joined;
    h.player = player;
    const ready = h.wait(E.READY_OK);
    h.emit(E.READY, { gameId: room.gameId, playerId: h.id, team: 'teamA' });
    await ready;
    const flipped = h.wait(E.FLIP_RESULT);
    h.emit(E.FLIP, { gameId: room.gameId });
    let s = await flipped;
    const t0 = Date.now();
    let finished;
    let botReveal = 0;
    let stalls = 0;
    while (!finished && Date.now() - t0 < 300000) {
      if (s.currentTurn === 'teamB') {
        // Bot hides: wait a beat, then guess at random.
        await sleep(300);
        const r = await guessAndWait(h, [h], { gameId: room.gameId, playerId: s.gameMaster, hand: Math.random() < 0.5 ? 'left' : 'right' });
        const ev = r[0][0];
        if (!ev) { stalls++; break; }
        if (ev.event === E.FINISHED) finished = ev.payload;
        else s = ev.payload.gameState;
      } else {
        // We hide: answer the bot's shuffle request, then wait for its guess.
        const req = await h.wait(E.EMPTY_PLAY, () => true, 15000).catch(() => null);
        if (req) {
          h.emit(E.PLAYING, { gameId: room.gameId, playerId: h.id });
          const mine = h.last(E.RECEIVE);
          h.emit(E.MOVE, { gameId: room.gameId, playerId: h.id, hand: mine?.hand ?? 'left' });
        }
        const ev = await Promise.race([h.wait(E.GUESS_RESULT, () => true, 20000).then((p) => ({ event: E.GUESS_RESULT, p })), h.wait(E.FINISHED, () => true, 20000).then((p) => ({ event: E.FINISHED, p }))]).catch(() => null);
        if (!ev) { stalls++; break; }
        if (ev.event === E.FINISHED) finished = ev.p;
        else { s = ev.p.gameState; if (ev.p.isGuessCorrect) botReveal++; }
      }
    }
    record('WS-020', 'Complete match against the bot finishes without stalling', finished && !stalls ? 'PASS' : 'FAIL', {
      seconds: Math.round((Date.now() - t0) / 1000),
      finished,
      botCorrectGuesses: botReveal,
      stalls,
    });
    h.close();
  },
};

const only = process.argv.slice(3);
for (const [name, fn] of Object.entries(scenarios)) {
  if (only.length && !only.includes(name)) continue;
  try {
    await fn();
  } catch (e) {
    record(name, 'scenario crashed', 'BLOCKED', { error: e.message });
  }
}
console.log(JSON.stringify(results, null, 2));
process.exit(0);
