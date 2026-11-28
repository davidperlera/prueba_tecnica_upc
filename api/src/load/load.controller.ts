import { Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '../auth/decorators';
import { LoadService, LoadSummary } from './load.service';

@Controller('load')
export class LoadController {
  constructor(private readonly loadService: LoadService) {}

  // HU-01: carga inicial sin token ("debe poder ejecutarse sin token para facilitar la instalación").
  @Public()
  @Post()
  @HttpCode(200)
  load(): Promise<LoadSummary> {
    return this.loadService.run();
  }
}
