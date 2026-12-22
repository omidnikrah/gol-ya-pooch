import { Events, GameAck, GameError } from '@gol-ya-pooch/shared';
import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  Logger,
} from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

@Catch()
export class WsValidationExceptionFilter extends BaseWsExceptionFilter {
  private readonly logger = new Logger('WsExceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const client = host.switchToWs().getClient<Socket>();
    const ack = host.getArgByIndex(2);
    const event = host.switchToWs().getPattern?.();
    const error = { ...this.toGameError(exception), event };

    client.emit(Events.GAME_EXCEPTION, error);
    if (typeof ack === 'function') ack({ ok: false, error } satisfies GameAck);
  }

  private toGameError(exception: unknown): GameError {
    if (exception instanceof WsException) {
      const error = exception.getError();
      if (typeof error === 'object' && error && 'type' in error) {
        return error as GameError;
      }
      return { type: 'internal', message: String(error) };
    }
    if (exception instanceof BadRequestException) {
      const response = exception.getResponse() as { message?: unknown };
      const message = Array.isArray(response?.message)
        ? response.message.join(', ')
        : String(response?.message ?? 'invalid payload');
      return { type: 'invalid_payload', message };
    }

    this.logger.error(exception);
    return { type: 'internal', message: 'internal error' };
  }
}
