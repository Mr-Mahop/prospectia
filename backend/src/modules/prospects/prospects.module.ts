import { Module } from '@nestjs/common';
import { ProspectsController } from './prospects.controller';
import { ProspectsService } from './prospects.service';
import { ScoringService } from '../scoring/scoring.service';
import { SourcesModule } from '../sources/sources.module';
import { DatabaseModule } from '../../database/database.module';

@Module({
  imports: [SourcesModule, DatabaseModule],
  controllers: [ProspectsController],
  providers: [ProspectsService, ScoringService],
  exports: [ProspectsService],
})
export class ProspectsModule {}