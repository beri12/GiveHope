import { PartialType } from '@nestjs/swagger';
import { Availability, DeliverableStatus, PartnerType, ProposalStatus, ServiceCategory } from '@prisma/client';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsObject, IsOptional, IsString, IsUrl, Length, Matches, Max, MaxLength, Min } from 'class-validator';
import { PageQuery } from '../common/pagination';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };
const MONEY = /^\d{1,12}(\.\d{1,2})?$/;

export class ProviderDto {
  @IsString() @Length(2, 120) displayName!: string;
  @IsString() @Length(5, 160) headline!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(6) @IsEnum(ServiceCategory, { each: true }) categories!: ServiceCategory[];
  @IsString() @Length(30, 6000) description!: string;
  @IsOptional() @IsArray() @ArrayMaxSize(40) @IsString({ each: true }) skills?: string[];
  @IsOptional() @IsInt() @Min(0) @Max(70) experienceYears?: number;
  @IsString() @Length(2, 60) country!: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsUrl(URL_OPTS, { each: true }) portfolioUrls?: string[];
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) certifications?: string[];
  @IsOptional() @IsEmail() contactEmail?: string;
  @IsOptional() @IsEnum(Availability) availability?: Availability;
  @IsOptional() @IsString() @MaxLength(300) pricing?: string;
  @IsOptional() @IsBoolean() isMentor?: boolean;
  @IsOptional() @IsString() organizationId?: string;
}
export class UpdateProviderDto extends PartialType(ProviderDto) {}
export class ProviderQuery extends PageQuery {
  @IsOptional() @IsEnum(ServiceCategory) category?: ServiceCategory;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsEnum(Availability) availability?: Availability;
  @IsOptional() @IsIn(['true']) mentor?: string;
  @IsOptional() @IsIn(['true']) verified?: string;
}
export class ListingDto {
  @IsString() @Length(3, 140) title!: string;
  @IsString() @Length(10, 4000) description!: string;
  @IsEnum(ServiceCategory) category!: ServiceCategory;
  @IsOptional() @Matches(MONEY) priceFrom?: string;
  @IsOptional() @IsString() @MaxLength(40) priceUnit?: string;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}
export class UpdateListingDto extends PartialType(ListingDto) {}

export class RequestDto {
  @IsString() @Length(5, 160) title!: string;
  @IsString() @Length(30, 8000) description!: string;
  @IsOptional() @IsString() @MaxLength(4000) objectives?: string;
  @IsEnum(PartnerType) partnerType!: PartnerType;
  @IsOptional() @IsArray() @ArrayMaxSize(6) @IsEnum(ServiceCategory, { each: true }) serviceCategories?: ServiceCategory[];
  @IsOptional() @Matches(MONEY) budgetMin?: string;
  @IsOptional() @Matches(MONEY) budgetMax?: string;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsString() @MaxLength(200) timeline?: string;
  @IsString() @Length(2, 60) country!: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsObject() details?: Record<string, string | number | boolean>;
  @IsOptional() @IsString() organizationId?: string;
  @IsOptional() @IsString() projectId?: string;
  @IsOptional() @IsString() innovationId?: string;
  @IsOptional() @IsBoolean() submit?: boolean;
}
export class UpdateRequestDto extends PartialType(RequestDto) {}
export class RequestQuery extends PageQuery {
  @IsOptional() @IsEnum(PartnerType) partnerType?: PartnerType;
  @IsOptional() @IsEnum(ServiceCategory) category?: ServiceCategory;
  @IsOptional() @IsString() country?: string;
}
export class AssignDto {
  @IsOptional() @IsString() facilitatorId?: string;
}
export class MatchDto {
  @IsString() providerId!: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
export class IntroDto {
  @IsString() providerId!: string;
  @IsString() @Length(10, 2000) note!: string;
}
export class CloseDto {
  @IsString() @Length(5, 4000) outcome!: string;
}
export class ProposalDto {
  @IsString() @Length(20, 6000) solution!: string;
  @IsString() @Length(10, 6000) scope!: string;
  @IsString() @Length(10, 4000) deliverables!: string;
  @IsString() @Length(2, 200) timeline!: string;
  @Matches(MONEY) estimatedCost!: string;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @IsString() @MaxLength(4000) experience?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsUrl(URL_OPTS, { each: true }) documents?: string[];
  @IsOptional() @IsEmail() contactEmail?: string;
}
export class ProposalStatusDto {
  @IsIn(['UNDER_REVIEW', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN']) status!: ProposalStatus;
  @IsOptional() @IsString() @MaxLength(1000) ownerNote?: string;
}
export class DeliverableDto {
  @IsString() @Length(3, 200) title!: string;
  @IsOptional() @IsDateString() dueDate?: string;
}
export class DeliverableUpdateDto {
  @IsOptional() @IsEnum(DeliverableStatus) status?: DeliverableStatus;
  @IsOptional() @IsUrl(URL_OPTS) evidenceUrl?: string;
}
export class FeedbackDto {
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsOptional() @IsString() @MaxLength(3000) comment?: string;
}
