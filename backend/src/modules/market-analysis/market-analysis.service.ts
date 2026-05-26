import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../../database/prisma.service';
import { AnalyzeMarketDto } from './dto/analyze.dto';

@Injectable()
export class MarketAnalysisService {
  private readonly logger = new Logger(MarketAnalysisService.name);
  private readonly claude: Anthropic;

  constructor(
    private prisma: PrismaService,
    private config: ConfigService,
  ) {
    this.claude = new Anthropic({ apiKey: this.config.get<string>('ANTHROPIC_API_KEY') });
  }

  async analyzeMarket(userId: string, dto: AnalyzeMarketDto) {
    const analysis = await this.prisma.marketAnalysis.create({
      data: { userId, platform: dto.platform, activitySector: dto.activityDescription, status: 'running' },
    });
    this.runAnalysis(analysis.id, dto).catch((err) =>
      this.logger.error(`Analyse error: ${(err as Error).message}`),
    );
    return { analysisId: analysis.id, status: 'running' };
  }

  private async runAnalysis(analysisId: string, dto: AnalyzeMarketDto) {
    try {
      const prompt = `Tu es un expert en prospection commerciale.
Activite: ${dto.activityDescription}
Plateforme: ${dto.platform}
${dto.targetLocation ? 'Zone: ' + dto.targetLocation : ''}
Retourne UNIQUEMENT un JSON avec: marketOverview, targetAudience, idealProspects, contentStrategy, actionPlan, score.`;

      const message = await this.claude.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        messages: [{ role: 'user', content: prompt }],
      });

      const content = message.content[0];
      if (content.type !== 'text') throw new Error('Reponse inattendue Claude');
      const analysisResult = JSON.parse(content.text);

      await this.prisma.marketAnalysis.update({
        where: { id: analysisId },
        data: { analysisResult, prospectsSuggested: analysisResult.idealProspects, status: 'done' },
      });
    } catch (err) {
      await this.prisma.marketAnalysis.update({ where: { id: analysisId }, data: { status: 'error' } });
      throw err;
    }
  }

  async getAnalysis(analysisId: string) {
    return this.prisma.marketAnalysis.findUnique({ where: { id: analysisId } });
  }

  async getUserAnalyses(userId: string) {
    return this.prisma.marketAnalysis.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, platform: true, activitySector: true, status: true, createdAt: true },
    });
  }
}
