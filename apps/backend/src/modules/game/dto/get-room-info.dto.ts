import { GameState } from '@gol-ya-pooch/shared';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class GetRoomInfoDTO {
  @IsString()
  @IsOptional()
  @MaxLength(64)
  gameId?: GameState['gameId'];
}
