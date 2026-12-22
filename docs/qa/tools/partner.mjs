// QA partner: a second, independent player that joins a table by its short
// code and plays sensibly, so a device can play a real two-client match.
// Usage: node docs/qa/tools/partner.mjs http://localhost:3100 ۶۳۶۹۶۰ [teamB]
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { io } = require('socket.io-client');

const [URL, code, team = 'teamB'] = process.argv.slice(2);
if (/apps\.omid\.toys/.test(URL)) throw new Error('refusing to use production');

const s = io(URL, { transports: ['websocket'] });
const log = (...a) => console.log(new Date().toISOString().slice(11, 23), ...a);
const hand = () => (Math.random() < 0.5 ? 'left' : 'right');
let gameId;
let state;
let me;
let flipped = false;

s.onAny((ev, p) => log('<-', ev, JSON.stringify(p)?.slice(0, 160)));

s.on('connect', () => {
  log('connected', s.id);
  s.emit('game:room:getInfo', { gameId: code });
});

s.on('game:room:infoFetched', (room) => {
  if (me) return;
  gameId = room.gameId;
  s.emit('game:room:join', { gameId: code, gameSize: room.gameSize, team });
});

s.on('game:player:joined', (p) => {
  me = p;
  s.emit('game:player:ready', { gameId, playerId: s.id, team });
});

const guessSoon = () =>
  setTimeout(() => {
    if (!state || state.currentTurn === team) return;
    const target = state.teams[state.currentTurn].members[0];
    s.emit('game:object:guessLocation', { gameId, playerId: target.id, hand: hand() });
  }, 2500);

s.on('game:room:stateUpdated', (st) => {
  state = st;
  const all = [...st.teams.teamA.members, ...st.teams.teamB.members];
  if (!flipped && !st.currentTurn && all.length === st.gameSize && all.every((m) => m.isReady)) {
    flipped = true;
    s.emit('game:room:coinFlip', { gameId });
  }
});

s.on('game:room:coinFlipResult', (st) => {
  state = st;
  // The phone waits 7 s for its coin toss before the first turn.
  setTimeout(guessSoon, 7000);
});

s.on('game:object:guessResult', ({ gameState }) => {
  state = gameState;
  setTimeout(guessSoon, 3000);
});

s.on('game:opponent:requestEmptyPlay', (pid) => {
  if (pid !== s.id) return;
  s.emit('game:player:playing', { gameId, playerId: s.id });
  s.emit('game:object:changeLocation', { gameId, playerId: s.id, hand: hand() });
});

s.on('game:room:finished', () => log('MATCH FINISHED'));
