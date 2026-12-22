import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ActionDTO {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  gameId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  round?: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  actionId?: string;
}

export const HANDS = ['left', 'right'] as const;
export const TEAMS = ['teamA', 'teamB'] as const;
