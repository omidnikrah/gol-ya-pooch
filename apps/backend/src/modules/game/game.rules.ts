import { randomUUID } from 'crypto';

import GameConfig from '@gol-ya-pooch/backend/config/game.config';
import {
  BOT_ID_PREFIX,
  FinishGamePayload,
  FinishReason,
  GameSize,
  GameState,
  HandPosition,
  IObjectLocation,
  TeamNames,
} from '@gol-ya-pooch/shared';

import { gameError } from '../../common/game-error';

const FIRST_TURN_DELAY = 7000;
const NEXT_ROUND_DELAY = 3000;
const MAX_REMEMBERED_ACTIONS = 32;

const randomHand = (): HandPosition => (Math.random() < 0.5 ? 'left' : 'right');

export const isBot = (id?: string | null) => !!id?.startsWith(BOT_ID_PREFIX);

export const opposite = (team: TeamNames): TeamNames =>
  team === 'teamA' ? 'teamB' : 'teamA';

export const members = (state: GameState) => [
  ...state.teams.teamA.members,
  ...state.teams.teamB.members,
];

export const botOf = (state: GameState) =>
  members(state).find((member) => isBot(member.id));

const isFull = (state: GameState) => members(state).length >= state.gameSize;

export const isMatchRunning = (state: GameState) =>
  state.phase === 'spreading' || state.phase === 'playing';

export const isPaused = (state: GameState) =>
  isMatchRunning(state) &&
  members(state).some(
    (member) => !isBot(member.id) && member.isConnected === false,
  );

export const findSeat = (state: GameState, playerId: string) => {
  for (const team of ['teamA', 'teamB'] as const) {
    const player = state.teams[team].members.find(({ id }) => id === playerId);
    if (player) return { team, player };
  }
  return null;
};

const assertSeated = (state: GameState, playerId: string) => {
  const seat = findSeat(state, playerId);
  if (!seat) throw gameError('not_in_room', 'you are not seated at this table');
  return seat;
};

const assertPhase = (state: GameState, ...phases: GameState['phase'][]) => {
  if (state.phase === 'finished' && !phases.includes('finished')) {
    throw gameError('game_finished', 'the match is over');
  }
  if (!phases.includes(state.phase)) {
    throw gameError('invalid_phase', `not allowed while ${state.phase}`);
  }
  if (isPaused(state)) {
    throw gameError('game_paused', 'waiting for a player to reconnect');
  }
};

const assertGuessing = (state: GameState, actor: string, target: string) => {
  if (assertSeated(state, actor).team === state.currentTurn) {
    throw gameError('not_your_turn', 'your team is hiding this round');
  }
  if (findSeat(state, target)?.team !== state.currentTurn) {
    throw gameError('invalid_target', 'that player is not hiding the gol');
  }
};

export const newGameState = (
  gameId: string,
  roomCode: string,
  gameSize: GameSize,
): GameState => ({
  gameId,
  roomCode,
  gameSize,
  gameMaster: null,
  currentTurn: null,
  objectLocation: null,
  round: 1,
  emptyPlays: gameSize / 2,
  scores: { teamA: 0, teamB: 0 },
  teams: { teamA: { members: [] }, teamB: { members: [] } },
  lastActivity: Date.now(),
  phase: 'waiting',
  revision: 0,
  matchId: randomUUID(),
  pendingEmptyPlay: null,
  filledHands: [],
  emptyHands: {},
  rematchVotes: [],
  result: null,
  recentActions: [],
});

export const isDuplicate = (
  state: GameState,
  { round, actionId }: { round?: number; actionId?: string } = {},
) => {
  if (actionId && state.recentActions?.includes(actionId)) return true;
  if (round !== undefined && round !== state.round) {
    throw gameError('stale_action', `action was for round ${round}`);
  }
  return false;
};

export const rememberAction = (state: GameState, actionId?: string) => {
  if (!actionId) return;
  state.recentActions = [...(state.recentActions ?? []), actionId].slice(
    -MAX_REMEMBERED_ACTIONS,
  );
};

export const joinTeam = (
  state: GameState,
  player: { id: string; name?: string },
  team: TeamNames,
) => {
  if (state.phase !== 'waiting') {
    throw gameError('game_started', 'this table has already started');
  }
  if (findSeat(state, player.id)) return;
  if (isFull(state) || state.teams[team].members.length >= state.gameSize / 2) {
    throw gameError('team_full', `${team} is full`);
  }
  state.teams[team].members.push({
    id: player.id,
    name: player.name,
    isReady: isBot(player.id),
    isConnected: true,
  });
};

export const freeTeam = (state: GameState): TeamNames | null => {
  if (state.phase !== 'waiting' || isFull(state) || botOf(state)) return null;
  if (members(state).some((member) => member.isConnected === false)) {
    return null;
  }
  const maxTeamPlayers = state.gameSize / 2;
  if (state.teams.teamA.members.length < maxTeamPlayers) return 'teamA';
  if (state.teams.teamB.members.length < maxTeamPlayers) return 'teamB';
  return null;
};

export const readyPlayer = (state: GameState, actor: string) => {
  const { player, team } = assertSeated(state, actor);
  assertPhase(state, 'waiting');
  player.isReady = true;
  return { ...player, team };
};

const startRound = (state: GameState, team: TeamNames, delay: number) => {
  const teamMembers = state.teams[team].members;
  const holder =
    teamMembers[teamMembers.length === 1 ? 0 : teamMembers.length % 2].id;

  state.currentTurn = team;
  state.gameMaster = holder;
  state.objectLocation = { playerId: holder, hand: randomHand() };
  state.emptyPlays = state.gameSize / 2;
  state.pendingEmptyPlay = null;
  state.filledHands = [];
  state.emptyHands = {};
  state.phase = state.gameSize > 2 ? 'spreading' : 'playing';
  state.roundStartsAt = Date.now() + delay;
};

export const flipCoin = (state: GameState, actor: string) => {
  assertSeated(state, actor);
  if (isMatchRunning(state) && state.round === 1) return false;
  assertPhase(state, 'waiting');
  if (!isFull(state) || members(state).some((member) => !member.isReady)) {
    throw gameError('invalid_phase', 'every seat must be taken and ready');
  }
  startRound(state, Math.random() < 0.5 ? 'teamA' : 'teamB', FIRST_TURN_DELAY);
  return true;
};

export const requestEmptyPlay = (
  state: GameState,
  actor: string,
  target: string,
) => {
  assertPhase(state, 'playing');
  assertGuessing(state, actor, target);
  if (state.emptyPlays <= 0) {
    throw gameError('empty_plays_exhausted', 'no empty plays left this round');
  }
  state.emptyPlays -= 1;
  state.pendingEmptyPlay = target;
};

export const startPlaying = (state: GameState, actor: string) => {
  assertPhase(state, 'playing');
  if (state.pendingEmptyPlay !== actor) {
    throw gameError('not_your_turn', 'nobody asked you to play');
  }
  if (state.objectLocation?.playerId !== actor) state.pendingEmptyPlay = null;
};

export const moveObject = (
  state: GameState,
  actor: string,
  target: string,
  hand: HandPosition,
) => {
  assertPhase(state, 'playing', 'spreading');
  const { team } = assertSeated(state, actor);
  if (state.objectLocation?.playerId !== actor) {
    throw gameError('not_your_turn', 'you are not holding the gol');
  }

  if (state.phase === 'playing') {
    if (state.pendingEmptyPlay !== actor || target !== actor) {
      throw gameError('not_your_turn', 'you can only hide when asked to play');
    }
    state.pendingEmptyPlay = null;
  } else {
    if (state.gameMaster !== actor) {
      throw gameError('not_your_turn', 'only the game master spreads');
    }
    const canReceive = target === actor || state.filledHands?.includes(target);
    if (findSeat(state, target)?.team !== team || !canReceive) {
      throw gameError('invalid_target', 'pass the gol to a teammate');
    }
  }

  state.objectLocation = { playerId: target, hand };
};

export const isSpreadComplete = (state: GameState) =>
  state.phase === 'spreading' &&
  (state.filledHands?.length ?? 0) + 1 >= state.gameSize / 2;

export const fillHand = (state: GameState, actor: string, target: string) => {
  assertPhase(state, 'spreading');
  const { team } = assertSeated(state, actor);
  if (state.gameMaster !== actor) {
    throw gameError('not_your_turn', 'only the game master spreads');
  }
  if (
    target === actor ||
    findSeat(state, target)?.team !== team ||
    state.filledHands?.includes(target) ||
    isSpreadComplete(state)
  ) {
    throw gameError('invalid_target', 'pass to a teammate with an empty fist');
  }
  state.filledHands = [...(state.filledHands ?? []), target];
  return state.filledHands;
};

const finishMatch = (
  state: GameState,
  winnerTeam: TeamNames,
  reason: FinishReason,
): FinishGamePayload => {
  state.phase = 'finished';
  state.pendingEmptyPlay = null;
  state.rematchVotes = [];
  state.result = {
    winnerTeam,
    finalScores: { ...state.scores },
    roundsPlayed: state.round,
    reason,
  };
  return state.result;
};

export interface RoundResult {
  isGuessCorrect: boolean;
  isFromEmptyHand: boolean;
  oldObjectLocation: IObjectLocation;
  finished: FinishGamePayload | null;
}

const resolveRound = (
  state: GameState,
  isGuessCorrect: boolean,
  isFromEmptyHand: boolean,
): RoundResult => {
  const oldObjectLocation = state.objectLocation;
  const scorer = isGuessCorrect
    ? opposite(state.currentTurn)
    : state.currentTurn;

  state.scores[scorer] += 1;
  state.round += 1;

  let finished: FinishGamePayload | null = null;
  if (state.scores[scorer] >= GameConfig.maxScores) {
    state.currentTurn = scorer;
    finished = finishMatch(state, scorer, 'score');
  } else {
    startRound(state, scorer, NEXT_ROUND_DELAY);
  }

  return { isGuessCorrect, isFromEmptyHand, oldObjectLocation, finished };
};

export const guess = (
  state: GameState,
  actor: string,
  target: string,
  hand: HandPosition,
) => {
  assertPhase(state, 'playing');
  assertGuessing(state, actor, target);
  const { objectLocation } = state;
  return resolveRound(
    state,
    objectLocation.playerId === target && objectLocation.hand === hand,
    false,
  );
};

export const callEmptyHand = (
  state: GameState,
  actor: string,
  target: string,
  hand: HandPosition | 'both',
) => {
  assertPhase(state, 'playing');
  assertGuessing(state, actor, target);

  const { objectLocation } = state;
  if (
    objectLocation.playerId === target &&
    (hand === 'both' || objectLocation.hand === hand)
  ) {
    return resolveRound(state, false, true);
  }

  const previous = state.emptyHands?.[target];
  state.emptyHands = {
    ...state.emptyHands,
    [target]: previous && previous !== hand ? 'both' : hand,
  };
  return null;
};

export const voteRematch = (state: GameState, actor: string) => {
  assertSeated(state, actor);
  if (state.phase !== 'finished') {
    throw gameError('invalid_phase', 'the match is not over');
  }
  state.rematchVotes = [...new Set([...(state.rematchVotes ?? []), actor])];

  const everyoneAgrees = members(state).every(
    (member) => isBot(member.id) || state.rematchVotes.includes(member.id),
  );
  if (!everyoneAgrees) return;

  members(state).forEach((member) => (member.isReady = true));
  Object.assign(state, {
    phase: 'waiting',
    matchId: randomUUID(),
    gameMaster: null,
    currentTurn: null,
    objectLocation: null,
    round: 1,
    emptyPlays: state.gameSize / 2,
    scores: { teamA: 0, teamB: 0 },
    pendingEmptyPlay: null,
    filledHands: [],
    emptyHands: {},
    rematchVotes: [],
    result: null,
    roundStartsAt: undefined,
  } satisfies Partial<GameState>);
};

export const setConnected = (
  state: GameState,
  playerId: string,
  isConnected: boolean,
) => {
  const seat = findSeat(state, playerId);
  if (!seat || seat.player.isConnected === isConnected) return false;
  seat.player.isConnected = isConnected;
  return true;
};

export const removePlayer = (state: GameState, playerId: string) => {
  const seat = findSeat(state, playerId);
  if (!seat) return null;

  const finished = isMatchRunning(state)
    ? finishMatch(state, opposite(seat.team), 'player_left')
    : null;
  const teamMembers = state.teams[seat.team].members;
  teamMembers.splice(teamMembers.indexOf(seat.player), 1);
  state.rematchVotes = (state.rematchVotes ?? []).filter(
    (id) => id !== playerId,
  );
  return { finished };
};
