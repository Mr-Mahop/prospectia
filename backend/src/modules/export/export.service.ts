import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);

  constructor(private prisma: PrismaService) {}

  async generateCsv(sessionId: string): Promise<string> {
    const leads = await this.prisma.lead.findMany({
      where: { sessionId },
      orderBy: { score: 'desc' },
    });

    const headers = ['Nom','Ville','Téléphone','Email','Site Web','Source','Note Google','Nb Avis','Score','Tier'];

    const rows = leads.map((l: any) => [
      l.name || '', l.city || '', l.phone || '', l.email || '',
      l.website || '', l.source || '', l.googleRating || '',
      l.reviewsCount || '', l.score ?? '', l.tier || '',
    ]);

    const csvLines = [
      headers.join(';'),
      ...rows.map((row) =>
        row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'),
      ),
    ];

    this.logger.log(`📄 CSV généré — ${rows.length} leads`);
    return csvLines.join('\n');
  }

  async generateExcel(sessionId: string): Promise<Buffer> {
    const leads = await this.prisma.lead.findMany({
      where: { sessionId },
      orderBy: { score: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'ProspectIA';

    const sheetA   = workbook.addWorksheet('⭐ Tier A');
    const sheetAll = workbook.addWorksheet('📋 Tous les leads');
    const sheetStats = workbook.addWorksheet('📊 Statistiques');

    this.buildLeadsSheet(sheetA,   leads.filter((l: any) => l.tier === 'A'));
    this.buildLeadsSheet(sheetAll, leads);
    this.buildStatsSheet(sheetStats, leads);

    const buffer = await workbook.xlsx.writeBuffer();
    this.logger.log(`📊 Excel généré — ${leads.length} leads`);
    return buffer as unknown as Buffer;
  }

  private buildLeadsSheet(sheet: ExcelJS.Worksheet, leads: any[]) {
    sheet.columns = [
      { header: 'Nom',         key: 'name',         width: 30 },
      { header: 'Ville',       key: 'city',         width: 18 },
      { header: 'Téléphone',   key: 'phone',        width: 18 },
      { header: 'Email',       key: 'email',        width: 32 },
      { header: 'Site Web',    key: 'website',      width: 30 },
      { header: 'Source',      key: 'source',       width: 14 },
      { header: 'Note Google', key: 'googleRating', width: 14 },
      { header: 'Nb Avis',     key: 'reviewsCount', width: 10 },
      { header: 'Score',       key: 'score',        width: 8  },
      { header: 'Tier',        key: 'tier',         width: 8  },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A2E' } };
    headerRow.height = 22;

    leads.forEach((lead) => {
      const row = sheet.addRow(lead);
      const tierColors: Record<string, string> = {
        A: 'FF0F9B58', B: 'FFF59E0B', C: 'FFEF4444',
      };
      const tierCell = row.getCell('tier');
      tierCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: tierColors[lead.tier] || 'FFAAAAAA' } };
      tierCell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      tierCell.alignment = { horizontal: 'center' };
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  }

  private buildStatsSheet(sheet: ExcelJS.Worksheet, leads: any[]) {
    const total     = leads.length;
    const tierA     = leads.filter((l) => l.tier === 'A').length;
    const tierB     = leads.filter((l) => l.tier === 'B').length;
    const tierC     = leads.filter((l) => l.tier === 'C').length;
    const withEmail = leads.filter((l) => l.email).length;

    sheet.addRow(['Indicateur', 'Valeur']);
    sheet.addRow(['Total leads', total]);
    sheet.addRow(['Tier A — Chauds', tierA]);
    sheet.addRow(['Tier B — Tièdes', tierB]);
    sheet.addRow(['Tier C — Froids', tierC]);
    sheet.addRow(['Leads avec email', withEmail]);
    sheet.addRow(['Taux email', `${total > 0 ? Math.round((withEmail/total)*100) : 0}%`]);

    sheet.getRow(1).font = { bold: true };
    sheet.columns = [{ width: 26 }, { width: 12 }];
  }
}