import { gameSize, type GameSize } from '@gol-ya-pooch/shared';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateGameRoomDTO {
  @IsIn(gameSize, {
    message: `gameSize must be one of the following values: ${gameSize.join(',')}`,
  })
  gameSize: GameSize;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  actionId?: string;
}
