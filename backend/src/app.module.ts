import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { ProspectsModule } from './modules/prospects/prospects.module';
import { ExportModule } from './modules/export/export.module';
import { AuthModule } from './modules/auth/auth.module';
import { MarketAnalysisModule } from './modules/market-analysis/market-analysis.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    ProspectsModule,
    ExportModule,
    AuthModule,
    MarketAnalysisModule,
    NotificationsModule,
  ],
})
export class AppModule {}