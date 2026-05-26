/* eslint-disable @typescript-eslint/no-unsafe-member-access */
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { RawLead } from '../../scoring/scoring.service';

const ACTOR_ID = 'compass~crawler-google-places';
const APIFY_BASE = 'https://api.apify.com/v2';

@Injectable()
export class GoogleMapsService {
  private readonly logger = new Logger(GoogleMapsService.name);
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
    this.logger.log(`🗺️  Google Maps — "${params.query}" à ${params.location}`);

    const input = {
      searchStringsArray: [`${params.query} ${params.location}`],
      maxCrawledPlacesPerSearch: params.maxResults,
      language: 'fr',
      scrapeContacts: true,
    };

    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
      const runRes = await axios.post(
        `${APIFY_BASE}/acts/${ACTOR_ID}/run-sync-get-dataset-items?token=${this.token}&format=json`,
        input,
        { timeout: 120_000 },
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const items: any[] = runRes.data || [];
      this.logger.log(`✅ Google Maps — ${items.length} résultats`);
      return items.map((item) => this.normalize(item, params.sessionId));
    } catch (err) {
      this.logger.error(`❌ Google Maps error: ${(err as Error).message}`);
      return [];
    }
  }

  private normalize(item: any, sessionId: string): RawLead {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const emails: string[] = item.emails || [];
    const socialProfiles: Record<string, string> = {};

    if (item.socialProfiles) {
      for (const sp of item.socialProfiles) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call
        socialProfiles[sp.type?.toLowerCase() || 'other'] = sp.url;
      }
    }

    return {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      name: item.title || 'Sans nom',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      address: item.address,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      city: item.city,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      phone: item.phone,
      email: emails[0] || undefined,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      website: item.website,
      source: 'google_maps',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      google_rating: item.totalScore,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      reviews_count: item.reviewsCount,
      social_profiles: socialProfiles,
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      raw_data: item,
      session_id: sessionId,
    };
  }
}
