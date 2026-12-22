import type { HandPosition, Player } from '@gol-ya-pooch/shared';
import { IsIn, IsString, MaxLength } from 'class-validator';

import { ActionDTO, HANDS } from './action.dto';

export class PlayerFillHandDTO extends ActionDTO {
  @IsString()
  @MaxLength(64)
  toPlayerId: Player['id'];

  @IsIn(HANDS)
  direction: HandPosition;
}
