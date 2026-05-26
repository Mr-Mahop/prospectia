/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { RawLead } from '../../scoring/scoring.service';

const ACTOR_ID = 'harvestapi~linkedin-post-search';
const APIFY_BASE = 'https://api.apify.com/v2';

@Injectable()
export class LinkedinService {
  private readonly logger = new Logger(LinkedinService.name);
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
    this.logger.log(`💼 LinkedIn — "${params.query}" ${params.location}`);

    const input = {
      searchQueries: [`${params.query} ${params.location}`],
      maxPosts: params.maxResults,
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
      const runRes = await axios.post(
        `${APIFY_BASE}/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${this.token}&format=json`,
        input,
        { timeout: 90_000 },
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      const items: any[] = runRes.data || [];
      this.logger.log(`✅ LinkedIn — ${items.length} résultats`);
      return items.map((item) => this.normalize(item, params.sessionId));
    } catch (err) {
      this.logger.error(`❌ LinkedIn error: ${(err as Error).message}`);
      return [];
    }
  }

  private normalize(item: any, sessionId: string): RawLead {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const author = item.author || {};
    return {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      name: author.name || item.authorName || 'Profil LinkedIn',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      website: author.website || undefined,
      source: 'linkedin',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      reviews_count: item.numLikes,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      social_profiles: { linkedin: author.url || item.postUrl || '' },
      raw_data: item,
      session_id: sessionId,
    };
  }
}
