import type { Player } from '@gol-ya-pooch/shared';
import { IsString, MaxLength } from 'class-validator';

import { ActionDTO } from './action.dto';

export class RequestEmptyPlayDTO extends ActionDTO {
  @IsString()
  @MaxLength(64)
  playerId: Player['id'];
}
