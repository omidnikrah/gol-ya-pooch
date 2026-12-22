import { IsBoolean } from 'class-validator';

export class PresenceDTO {
  @IsBoolean()
  away: boolean;
}
