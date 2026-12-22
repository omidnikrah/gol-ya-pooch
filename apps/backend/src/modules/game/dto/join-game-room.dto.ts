import { GameSize, gameSize, GameState, TeamNames } from '@gol-ya-pooch/shared';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

import { TEAMS } from './action.dto';

export class JoinGameRoomDTO {
  @IsIn(gameSize, {
    message: `gameSize must be one of the following values: ${gameSize.join(',')}`,
  })
  gameSize: GameSize;

  @IsString()
  @IsOptional()
  @MaxLength(64)
  gameId?: GameState['gameId'];

  @IsOptional()
  @IsIn(TEAMS)
  team?: TeamNames;

  @IsString()
  @IsOptional()
  @MaxLength(32)
  playerName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  actionId?: string;
}
