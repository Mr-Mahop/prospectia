import { Controller, Post, Get, Body, Param, Req, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { MarketAnalysisService } from './market-analysis.service';
import { AnalyzeMarketDto } from './dto/analyze.dto';

@ApiTags('market-analysis')
@Controller('market')
@UseGuards(AuthGuard('jwt'))
@ApiBearerAuth()
export class MarketAnalysisController {
  constructor(private readonly service: MarketAnalysisService) {}

  @Post('analyze')
  @ApiOperation({ summary: 'Lancer une analyse de marché IA' })
  analyze(@Req() req: any, @Body() dto: AnalyzeMarketDto) {
    return this.service.analyzeMarket(req.user.sub, dto);
  }

  @Get('report/:id')
  @ApiOperation({ summary: 'Récupérer le rapport d\'analyse' })
  getReport(@Param('id') id: string) {
    return this.service.getAnalysis(id);
  }

  @Get('my-analyses')
  @ApiOperation({ summary: 'Toutes mes analyses de marché' })
  getMyAnalyses(@Req() req: any) {
    return this.service.getUserAnalyses(req.user.sub);
  }
}