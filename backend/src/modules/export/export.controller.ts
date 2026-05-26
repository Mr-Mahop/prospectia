import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { Response } from 'express';
import { ExportService } from './export.service';

@ApiTags('export')
@Controller('export')
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Get('csv/:sessionId')
  @ApiOperation({ summary: 'Exporter les leads en CSV' })
  async exportCsv(
    @Param('sessionId') sessionId: string,
    @Res() res: Response,
  ) {
    const csv = await this.exportService.generateCsv(sessionId);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="leads-${sessionId}.csv"`,
    );
    // BOM UTF-8 pour que Excel ouvre correctement les accents
    res.send('\uFEFF' + csv);
  }

  @Get('excel/:sessionId')
  @ApiOperation({ summary: 'Exporter les leads en Excel (.xlsx)' })
  async exportExcel(
    @Param('sessionId') sessionId: string,
    @Res() res: Response,
  ) {
    const buffer = await this.exportService.generateExcel(sessionId);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="leads-${sessionId}.xlsx"`,
    );
    res.send(buffer);
  }
}