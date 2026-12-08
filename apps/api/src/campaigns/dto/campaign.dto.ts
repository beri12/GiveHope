import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Category } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, IsUrl, Length, Max, MaxLength, Min, MinLength,
} from 'class-validator';

export const SORTS = ['trending', 'recent', 'funded', 'close', 'closing_soon'] as const;
export type Sort = (typeof SORTS)[number];
export const CURRENCIES = ['usd', 'eur', 'gbp', 'kes', 'ngn', 'zar', 'ghs', 'inr', 'cad', 'aud'] as const;

export class ListCampaignsQuery {
  @IsOptional() @IsString() @MaxLength(100)
  q?: string;

  @IsOptional() @IsEnum(Category)
  category?: Category;

  @IsOptional() @IsString() @MaxLength(60)
  region?: string;

  @IsOptional() @IsIn(['true', 'false'])
  verified?: string;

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

  @IsString() @IsNotEmpty() @MaxLength(120)
  location!: string;

  @IsOptional() @IsString() @MaxLength(60)
  region?: string;

  @IsInt() @Min(100) @Max(10_000_000)
  goal!: number; // whole currency units

  @IsOptional() @IsIn(CURRENCIES as unknown as string[])
  currency?: string;

  @IsOptional() @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  coverUrl?: string;

  @IsOptional() @IsUrl({ protocols: ['https', 'http'], require_protocol: true })
  videoUrl?: string;

  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsUrl({ protocols: ['https', 'http'], require_protocol: true }, { each: true })
  gallery?: string[];

  @IsOptional() @IsDateString()
  endsAt?: string;

  @IsOptional() @IsString() @MaxLength(120)
  beneficiaryName?: string;

  @IsOptional() @IsString() @MaxLength(80)
  beneficiaryRelation?: string;

  @IsOptional() @IsString()
  organizationId?: string;

  /** true → submit for review immediately; false/omitted → saved as a draft. */
  @IsOptional() @IsBoolean()
  submit?: boolean;
}

export class UpdateCampaignDto extends PartialType(OmitType(CreateCampaignDto, ['submit', 'organizationId'] as const)) {}

export class ModerateDto {
  @IsIn(['APPROVE', 'REJECT', 'SUSPEND', 'REINSTATE'])
  decision!: 'APPROVE' | 'REJECT' | 'SUSPEND' | 'REINSTATE';

  @IsOptional() @IsString() @MaxLength(1000)
  note?: string;
}

export class CampaignUpdateDto {
  @IsString() @Length(3, 140)
  title!: string;

  @IsString() @Length(10, 10000)
  body!: string;
}
