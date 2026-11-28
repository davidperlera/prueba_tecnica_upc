import { Controller, HttpCode, Post } from '@nestjs/common';
import { LoadService, LoadSummary } from './load.service';

@Controller('load')
export class LoadController {
  constructor(private readonly loadService: LoadService) {}

  // HU-01: carga inicial, sin token (se marcará @Public() cuando exista el guard global en el paso 04).
  @Post()
  @HttpCode(200)
  load(): Promise<LoadSummary> {
    return this.loadService.run();
  }
}
