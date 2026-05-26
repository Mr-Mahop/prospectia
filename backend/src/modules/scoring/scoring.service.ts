import { Injectable } from '@nestjs/common';

export interface RawLead {
  name: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  website?: string;
  source: 'google_maps' | 'linkedin' | 'facebook';
  google_rating?: number;
  reviews_count?: number;
  social_profiles?: Record<string, string>;
  raw_data?: any;
  session_id: string;
}

export interface ScoredLead extends RawLead {
  score: number;
  tier: 'A' | 'B' | 'C';
}

@Injectable()
export class ScoringService {
  scoreLead(lead: RawLead): ScoredLead {
    let score = 0;

    // ── Contacts ──────────────────────────────
    if (lead.email) score += 3;
    if (lead.phone) score += 1;
    if (lead.social_profiles && Object.keys(lead.social_profiles).length > 0) {
      score += 1;
    }

    // ── Présence web ──────────────────────────
    if (lead.website) {
      score += 2;
    } else {
      score += 1; // pas de site = opportunité
    }

    // ── Réputation Google ─────────────────────
    if (lead.google_rating !== undefined) {
      if (lead.google_rating >= 4.0) score += 1;
      else if (lead.google_rating < 3.5) score += 2;
    }

    // ── Taille estimée ────────────────────────
    if (lead.reviews_count !== undefined) {
      if (lead.reviews_count < 20) score += 1;
      else if (lead.reviews_count > 100) score += 1;
    }

    const tier = score >= 7 ? 'A' : score >= 4 ? 'B' : 'C';
    return { ...lead, score, tier };
  }

  scoreLeads(leads: RawLead[]): ScoredLead[] {
    return leads
      .map((lead) => this.scoreLead(lead))
      .sort((a, b) => b.score - a.score);
  }

  getStats(leads: ScoredLead[]) {
    const total = leads.length;
    const tierA = leads.filter((l) => l.tier === 'A').length;
    const tierB = leads.filter((l) => l.tier === 'B').length;
    const tierC = leads.filter((l) => l.tier === 'C').length;
    const withEmail = leads.filter((l) => l.email).length;
    const withPhone = leads.filter((l) => l.phone).length;
    const avgScore =
      total > 0
        ? Math.round(leads.reduce((s, l) => s + l.score, 0) / total)
        : 0;

    return {
      total,
      tierA,
      tierB,
      tierC,
      emailRate: total > 0 ? Math.round((withEmail / total) * 100) : 0,
      phoneRate: total > 0 ? Math.round((withPhone / total) * 100) : 0,
      avgScore,
    };
  }
}
