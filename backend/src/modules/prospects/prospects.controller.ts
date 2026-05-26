import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ProspectsService } from './prospects.service';
import { SearchProspectsDto } from './dto/search-prospects.dto';

@ApiTags('prospects')
@Controller('prospects')
export class ProspectsController {
  constructor(private readonly prospectsService: ProspectsService) {}

  @Get('health')
  @ApiOperation({ summary: "Santé de l'API" })
  health() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Post('search')
  @ApiOperation({ summary: 'Lancer une prospection' })
  async search(@Body() dto: SearchProspectsDto) {
    return this.prospectsService.startSearch(dto);
  }

  @Get('session/:id')
  @ApiOperation({ summary: "Résultats d'une session" })
  async getSession(@Param('id') id: string) {
    return this.prospectsService.getSessionResults(id);
  }

  @Get('leads')
  @ApiOperation({ summary: 'Liste des leads avec filtres' })
  async getLeads(
    @Query('tier') tier?: string,
    @Query('source') source?: string,
    @Query('limit') limit?: number,
  ) {
    return this.prospectsService.getLeads({ tier, source, limit });
  }
}
