import { randomUUID } from 'crypto';

import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';

const KEY = 'backend:instance-lease';
const TTL = 15_000;
const RENEW_INTERVAL = 5_000;
const WAIT_FOR_PREVIOUS = 60_000;

const RENEW = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('pexpire', KEYS[1], ARGV[2]) else return 0 end`;
const RELEASE = `if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end`;

// Room locks and game timers live in memory, so only one backend may serve a
// Redis database. A second one waits out a rolling restart, then gives up.
@Injectable()
export class InstanceLease implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(InstanceLease.name);
  private readonly id = randomUUID();
  private renewTimer?: NodeJS.Timeout;

  constructor(private readonly redis: Redis) {}

  async onModuleInit() {
    const giveUpAt = Date.now() + WAIT_FOR_PREVIOUS;

    while (!(await this.redis.set(KEY, this.id, 'PX', TTL, 'NX'))) {
      if (Date.now() > giveUpAt) {
        throw new Error(
          'Another backend instance holds the game lease. Run exactly one instance per Redis database.',
        );
      }
      this.logger.warn('Waiting for the previous backend instance to stop…');
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    this.renewTimer = setInterval(async () => {
      const renewed = await this.redis
        .eval(RENEW, 1, KEY, this.id, TTL)
        .catch((error) => this.logger.error(error));
      if (renewed === 0) {
        this.logger.error(
          'Lost the instance lease to another backend, exiting.',
        );
        process.exit(1);
      }
    }, RENEW_INTERVAL);
    this.renewTimer.unref();
  }

  async isHeld() {
    return (
      this.redis.status === 'ready' && (await this.redis.get(KEY)) === this.id
    );
  }

  async onApplicationShutdown() {
    clearInterval(this.renewTimer);
    await this.redis.eval(RELEASE, 1, KEY, this.id).catch(() => undefined);
  }
}
