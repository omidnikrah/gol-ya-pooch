import type { GameErrorType } from '@gol-ya-pooch/shared';
import { WsException } from '@nestjs/websockets';

export const gameError = (type: GameErrorType, message: string = type) =>
  new WsException({ type, message });
