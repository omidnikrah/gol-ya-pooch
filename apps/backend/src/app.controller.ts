import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';

import { AppService } from './app.service';
import { InstanceLease } from './modules/redis/instance-lease';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly lease: InstanceLease,
  ) {}

  @Get()
  getData() {
    return this.appService.getData();
  }

  // HTTP only listens after the lease is taken and rooms are recovered.
  @Get('health')
  async health() {
    if (!(await this.lease.isHeld().catch(() => false))) {
      throw new ServiceUnavailableException();
    }
    return { status: 'ok' };
  }
}
