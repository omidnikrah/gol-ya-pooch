import { gameSize } from '../constants';

export type HandPosition = 'left' | 'right';
export type TeamNames = 'teamA' | 'teamB';
export type CoinSide = 'Head' | 'Tail';

export type MatchPhase = 'waiting' | 'spreading' | 'playing' | 'finished';
export type FinishReason = 'score' | 'player_left';
export type DeadlineType = 'bot_guess' | 'spread' | 'reconnect';

export type GameErrorType =
  | 'invalid_payload'
  | 'not_in_room'
  | 'invalid_phase'
  | 'not_your_turn'
  | 'invalid_target'
  | 'stale_action'
  | 'game_finished'
  | 'game_paused'
  | 'game_started'
  | 'game_not_found'
  | 'game_expired'
  | 'team_full'
  | 'rate_limited'
  | 'empty_plays_exhausted'
  | 'internal';

export interface GameError {
  type: GameErrorType;
  message: string;
  event?: string;
}

export type GameAck =
  | { ok: true; revision?: number }
  | { ok: false; error: GameError };

export interface Player {
  id: string;
  name?: string;
  isReady: boolean;
  isConnected?: boolean;
}

export interface PrivatePlayerData extends Player {
  team: TeamNames;
  objectLocation?: IObjectLocation | null;
}

export interface Team {
  members: Player[];
}

type Teams = Record<TeamNames, Team>;
type Scores = Record<TeamNames, number>;
export type GameSize = (typeof gameSize)[number];

export interface IObjectLocation {
  hand: HandPosition;
  playerId: Player['id'];
}

export interface GameState {
  gameId: string;
  /** Short code for joining from a phone. The web app keeps using gameId. */
  roomCode?: string;
  gameSize: GameSize;
  gameMaster: Player['id'];
  currentTurn: TeamNames;
  objectLocation: IObjectLocation;
  round: number;
  emptyPlays: number;
  scores: Scores;
  teams: Teams;
  lastActivity: number;
  phase: MatchPhase;
  revision: number;
  matchId: string;
  pendingEmptyPlay?: Player['id'] | null;
  filledHands?: Player['id'][];
  emptyHands?: Record<Player['id'], HandPosition | 'both'>;
  rematchVotes?: Player['id'][];
  result?: FinishGamePayload | null;
  roundStartsAt?: number;
  recentActions?: string[];
}

export type PublicGameState = Omit<
  GameState,
  'objectLocation' | 'recentActions'
> & {
  /** Relative, so a phone with a wrong clock still counts down correctly. */
  deadline?: { type: DeadlineType; endsInMs: number } | null;
};

export interface FinishGamePayload {
  winnerTeam: TeamNames;
  finalScores: Scores;
  roundsPlayed: number;
  reason?: FinishReason;
}

export interface GameSyncPayload {
  gameState: PublicGameState;
  player: PrivatePlayerData | null;
}

export interface SessionPayload {
  playerId: string;
  token: string;
  gameId: string | null;
}

export interface PlayerFillHand {
  fromPlayerId: Player['id'];
  toPlayerId: Player['id'];
  direction: HandPosition;
  filledHands: Player['id'][];
}
