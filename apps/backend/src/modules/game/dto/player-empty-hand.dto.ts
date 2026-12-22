import type { HandPosition, Player } from '@gol-ya-pooch/shared';
import { IsIn, IsString, MaxLength } from 'class-validator';

import { ActionDTO, HANDS } from './action.dto';

export class PlayerEmptyHandDTO extends ActionDTO {
  @IsString()
  @MaxLength(64)
  playerId: Player['id'];

  @IsIn([...HANDS, 'both'])
  hand: HandPosition | 'both';
}
