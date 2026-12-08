import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Category, CampaignStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray, IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength,
} from 'class-validator';

export const SORTS = ['trending', 'recent', 'funded', 'close'] as const;
export type Sort = (typeof SORTS)[number];

export class ListCampaignsQuery {
  @IsOptional() @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsEnum(Category)
  category?: Category;

  @IsOptional() @IsString()
  region?: string;

  @ApiPropertyOptional({ enum: SORTS })
  @IsOptional() @IsIn(SORTS as unknown as string[])
  sort?: Sort = 'trending';

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number = 1;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(60)
  pageSize?: number = 12;
}

export class CreateCampaignDto {
  @IsString() @MinLength(8) @MaxLength(120)
  title!: string;

  @IsString() @MinLength(20) @MaxLength(10000)
  story!: string;

  @IsEnum(Category)
  category!: Category;

  @IsString() @MaxLength(120)
  location!: string;

  @IsOptional() @IsString()
  region?: string;

  @IsInt() @Min(100) @Max(10_000_000)
  goal!: number; // whole currency units

  @IsOptional() @IsUrl()
  coverUrl?: string;

  @IsOptional() @IsUrl()
  videoUrl?: string;

  @IsOptional() @IsArray() @IsUrl({}, { each: true })
  gallery?: string[];

  @IsOptional() @IsDateString()
  endsAt?: string;

  @IsOptional() @IsEnum(CampaignStatus)
  status?: CampaignStatus;
}

export class UpdateCampaignDto extends PartialType(CreateCampaignDto) {}
