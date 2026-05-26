import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class DatabaseService implements OnModuleInit {
  private client: SupabaseClient;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    const url = this.config.get<string>('SUPABASE_URL');
    const key = this.config.get<string>('SUPABASE_SERVICE_KEY');

    if (!url || !key) {
      throw new Error(
        '❌ SUPABASE_URL et SUPABASE_SERVICE_KEY sont requis dans .env',
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    this.client = createClient(url, key);
    console.log('✅ Supabase connecté');
  }

  getClient(): SupabaseClient {
    return this.client;
  }

  async insertLeads(leads: any[]) {
    const { data, error } = await this.client
      .from('leads')
      .insert(leads)
      .select();
    if (error) throw new Error(`Erreur insertion: ${error.message}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data;
  }

  async getLeadsBySession(sessionId: string) {
    const { data, error } = await this.client
      .from('leads')
      .select('*')
      .eq('session_id', sessionId)
      .order('score', { ascending: false });
    if (error) throw new Error(`Erreur leads: ${error.message}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data;
  }

  async getLeads(filters: { tier?: string; source?: string; limit?: number }) {
    let query = this.client
      .from('leads')
      .select('*')
      .order('score', { ascending: false })
      .limit(filters.limit || 50);

    if (filters.tier) query = query.eq('tier', filters.tier);
    if (filters.source) query = query.eq('source', filters.source);

    const { data, error } = await query;
    if (error) throw new Error(`Erreur leads: ${error.message}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data;
  }

  async createSession(session: {
    query: string;
    location: string;
    sources: string[];
  }) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { data, error } = await this.client
      .from('sessions')
      .insert({ ...session, status: 'running' })
      .select()
      .single();
    if (error) throw new Error(`Erreur session: ${error.message}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data;
  }

  async updateSession(
    sessionId: string,
    updates: { status?: string; leads_count?: number },
  ) {
    const { error } = await this.client
      .from('sessions')
      .update(updates)
      .eq('id', sessionId);
    if (error) throw new Error(`Erreur update: ${error.message}`);
  }

  async getSession(sessionId: string) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
    const { data, error } = await this.client
      .from('sessions')
      .select('*')
      .eq('id', sessionId)
      .single();
    if (error) throw new Error(`Session introuvable: ${error.message}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return data;
  }
}
