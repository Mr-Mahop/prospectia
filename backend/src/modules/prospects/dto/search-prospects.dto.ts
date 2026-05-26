import {
  IsString,
  IsArray,
  IsOptional,
  IsNumber,
  Min,
  Max,
  ArrayMinSize,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SearchProspectsDto {
  @ApiProperty({ example: 'restaurant' })
  @IsString()
  query: string;

  @ApiProperty({ example: 'Lyon, France' })
  @IsString()
  location: string;

  @ApiProperty({ example: ['google_maps', 'facebook'] })
  @IsArray()
  @ArrayMinSize(1)
  sources: Array<'google_maps' | 'linkedin' | 'facebook'>;

  @ApiProperty({ example: 100 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  @Max(500)
  maxResults?: number = 100;
}
