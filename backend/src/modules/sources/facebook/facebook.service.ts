import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { RawLead } from '../../scoring/scoring.service';

const ACTOR_ID = 'apify~facebook-pages-scraper';
const APIFY_BASE = 'https://api.apify.com/v2';

@Injectable()
export class FacebookService {
  private readonly logger = new Logger(FacebookService.name);
  private readonly token: string;

  constructor(private config: ConfigService) {
    this.token = this.config.get<string>('APIFY_API_TOKEN') || '';
  }

  async scrape(params: {
    query: string;
    location: string;
    maxResults: number;
    sessionId: string;
  }): Promise<RawLead[]> {
    this.logger.log(`📘 Facebook — "${params.query}" ${params.location}`);

    const input = {
      query: `${params.query} ${params.location}`,
      maxPages: Math.ceil(params.maxResults / 10),
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      const runRes = await axios.post(
        `${APIFY_BASE}/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${this.token}&format=json`,
        input,
        { timeout: 90_000 },
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const items: any[] = runRes.data || [];
      this.logger.log(`✅ Facebook — ${items.length} résultats`);
      return items.map((item) => this.normalize(item, params.sessionId));
    } catch (err) {
      this.logger.error(`❌ Facebook error: ${(err as Error).message}`);
      return [];
    }
  }

  private normalize(item: any, sessionId: string): RawLead {
    return {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      name: item.title || item.name || 'Page Facebook',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      address: item.address,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      city: item.city,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      phone: item.phone,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      email: item.email,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      website: item.website,
      source: 'facebook',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      google_rating: item.rating,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      reviews_count: item.reviewCount || item.likes,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      social_profiles: { facebook: item.url || '' },
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      raw_data: item,
      session_id: sessionId,
    };
  }
}
