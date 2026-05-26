import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AnalyzeMarketDto {
  @ApiProperty({ enum: ['facebook', 'linkedin'] })
  @IsEnum(['facebook', 'linkedin'])
  platform: 'facebook' | 'linkedin';

  @ApiProperty({ example: 'https://facebook.com/moncompte' })
  @IsString()
  accountUrl: string;

  @ApiProperty({ example: 'Restaurant gastronomique Lyon' })
  @IsString()
  activityDescription: string;

  @ApiProperty({ example: 'Lyon, France', required: false })
  @IsOptional()
  @IsString()
  targetLocation?: string;
}