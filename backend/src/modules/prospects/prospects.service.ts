import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ScoringService } from '../scoring/scoring.service';
import { GoogleMapsService } from '../sources/google-maps/google-maps.service';
import { LinkedinService } from '../sources/linkedin/linkedin.service';
import { FacebookService } from '../sources/facebook/facebook.service';
import { SearchProspectsDto } from './dto/search-prospects.dto';

@Injectable()
export class ProspectsService {
  private readonly logger = new Logger(ProspectsService.name);

  constructor(
    private prisma: PrismaService,
    private scoring: ScoringService,
    private googleMaps: GoogleMapsService,
    private linkedin: LinkedinService,
    private facebook: FacebookService,
  ) {}

  async startSearch(dto: SearchProspectsDto) {
    const session = await this.prisma.session.create({
      data: {
        query: dto.query,
        location: dto.location,
        sources: dto.sources,
        status: 'running',
      },
    });

    this.runPipeline(session.id, dto).catch((err) =>
      this.logger.error(`Pipeline error [${session.id}]: ${err.message}`),
    );

    return {
      sessionId: session.id,
      status: 'running',
      message: "Prospection lancée — utilisez sessionId pour suivre l'avancement.",
    };
  }

  private async runPipeline(sessionId: string, dto: SearchProspectsDto) {
    try {
      const params = {
        query: dto.query,
        location: dto.location,
        maxResults: dto.maxResults || 100,
        sessionId,
      };

      const tasks: Promise<any[]>[] = [];
      if (dto.sources.includes('google_maps')) tasks.push(this.googleMaps.scrape(params));
      if (dto.sources.includes('linkedin'))    tasks.push(this.linkedin.scrape(params));
      if (dto.sources.includes('facebook'))    tasks.push(this.facebook.scrape(params));

      const results = await Promise.all(tasks);
      const rawLeads = results.flat();
      this.logger.log(`📊 Brut: ${rawLeads.length} leads`);

      const deduped = this.deduplicate(rawLeads);
      this.logger.log(`🔍 Après dédup: ${deduped.length} leads`);

      const scoredLeads = this.scoring.scoreLeads(deduped);

      if (scoredLeads.length > 0) {
        await this.prisma.lead.createMany({
          data: scoredLeads.map((lead) => ({
            name:          lead.name,
            address:       lead.address,
            city:          lead.city,
            phone:         lead.phone,
            email:         lead.email,
            website:       lead.website,
            source:        lead.source,
            googleRating:  lead.google_rating,
            reviewsCount:  lead.reviews_count,
            score:         lead.score,
            tier:          lead.tier,
            socialProfiles: lead.social_profiles ?? {},
            rawData:       lead.raw_data ?? {},
            sessionId,
          })),
        });
      }

      await this.prisma.session.update({
        where: { id: sessionId },
        data: { status: 'done', leadsCount: scoredLeads.length },
      });

      const stats = this.scoring.getStats(scoredLeads);
      this.logger.log(
        `✅ Session ${sessionId} — ${stats.total} leads (A:${stats.tierA} B:${stats.tierB} C:${stats.tierC})`,
      );
    } catch (err) {
      await this.prisma.session.update({
        where: { id: sessionId },
        data: { status: 'error' },
      });
      throw err;
    }
  }

  async getSessionResults(sessionId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id: sessionId },
    });
    if (!session) throw new NotFoundException(`Session ${sessionId} introuvable`);

    const leads = await this.prisma.lead.findMany({
      where: { sessionId },
      orderBy: { score: 'desc' },
    });

    const stats = this.scoring.getStats(leads as any);
    return { session, leads, stats };
  }

  async getLeads(filters: { tier?: string; source?: string; limit?: number }) {
    return this.prisma.lead.findMany({
      where: {
        ...(filters.tier   ? { tier: filters.tier }     : {}),
        ...(filters.source ? { source: filters.source } : {}),
      },
      orderBy: { score: 'desc' },
      take: filters.limit || 50,
    });
  }

  private deduplicate(leads: any[]): any[] {
    const seen = new Set<string>();
    return leads.filter((lead) => {
      const key = `${(lead.name || '').toLowerCase().trim()}_${(lead.city || '').toLowerCase().trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
}