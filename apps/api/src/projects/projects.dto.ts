import { PartialType } from '@nestjs/swagger';
import {
  BudgetCategory, ExpenseStatus, FundingSourceStatus, FundingType, MilestoneStatus, PartnerType, ProjectCategory, ProjectInterestType, ProjectStage, RequestStatus, UpdateKind,
} from '@prisma/client';
import { ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUrl, Length, Matches, MaxLength, Min } from 'class-validator';
import { PageQuery } from '../common/pagination';

const URL_OPTS = { require_protocol: true, protocols: ['http', 'https'] };
/** Money as a string with up to 2 decimals, e.g. "12500.00". */
const MONEY = /^\d{1,12}(\.\d{1,2})?$/;

export class ProjectDto {
  @IsString() @Length(5, 140) title!: string;
  @IsString() @Length(10, 400) summary!: string;
  @IsEnum(ProjectCategory) category!: ProjectCategory;
  @IsString() @Length(2, 60) country!: string;
  @IsOptional() @IsString() @MaxLength(120) location?: string;
  @IsOptional() @IsString() @MaxLength(6000) problem?: string;
  @IsOptional() @IsString() @MaxLength(6000) objectives?: string;
  @IsOptional() @IsString() @MaxLength(12000) description?: string;
  @IsOptional() @IsString() @MaxLength(160) implementingOrg?: string;
  @IsOptional() @IsString() @MaxLength(4000) targetBeneficiaries?: string;
  @IsOptional() @IsInt() @Min(0) beneficiaryCount?: number;
  @IsOptional() @IsString() @MaxLength(4000) expectedResults?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() endDate?: string;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsOptional() @Matches(MONEY) totalBudget?: string;
  @IsOptional() @IsUrl(URL_OPTS) budgetDocumentUrl?: string;
  @IsOptional() @IsArray() @IsEnum(PartnerType, { each: true }) requiredPartners?: PartnerType[];
  @IsOptional() @IsArray() @ArrayMaxSize(30) @IsString({ each: true }) requiredSkills?: string[];
  @IsOptional() @IsString() @MaxLength(4000) risks?: string;
  @IsOptional() @IsString() @MaxLength(4000) indicators?: string;
  @IsOptional() @IsUrl(URL_OPTS) coverUrl?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(10) @IsUrl(URL_OPTS, { each: true }) images?: string[];
  @IsOptional() @IsUrl(URL_OPTS) videoUrl?: string;
  @IsOptional() @IsString() organizationId?: string;
  @IsOptional() @IsString() campaignId?: string;
}
export class UpdateProjectDto extends PartialType(ProjectDto) {}

export class ProjectQuery extends PageQuery {
  @IsOptional() @IsEnum(ProjectCategory) category?: ProjectCategory;
  @IsOptional() @IsEnum(ProjectStage) stage?: ProjectStage;
  @IsOptional() @IsIn(['SEEKING_FUNDING', 'PARTIALLY_FUNDED', 'FULLY_FUNDED']) funding?: string;
  @IsOptional() @IsString() country?: string;
  @IsOptional() @IsEnum(PartnerType) partner?: PartnerType;
  @IsOptional() @IsIn(['recent', 'budget', 'ending']) sort?: string;
}

export class StageDto {
  @IsEnum(ProjectStage) stage!: ProjectStage;
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
export class BudgetItemDto {
  @IsEnum(BudgetCategory) category!: BudgetCategory;
  @IsString() @Length(2, 200) description!: string;
  @Matches(MONEY) amount!: string;
}
export class MilestoneDto {
  @IsString() @Length(3, 140) title!: string;
  @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsOptional() @IsDateString() startDate?: string;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @Matches(MONEY) budget?: string;
  @IsOptional() @IsInt() sortOrder?: number;
}
export class MilestoneUpdateDto extends PartialType(MilestoneDto) {
  @IsOptional() @IsEnum(MilestoneStatus) status?: MilestoneStatus;
  @IsOptional() @IsDateString() completedAt?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(20) @IsUrl(URL_OPTS, { each: true }) evidenceUrls?: string[];
}
export class DocDto {
  @IsString() @Length(2, 120) name!: string;
  @IsUrl(URL_OPTS) url!: string;
  @IsOptional() @IsBoolean() isPublic?: boolean;
}
export class ProjectUpdateDto {
  @IsOptional() @IsEnum(UpdateKind) kind?: UpdateKind;
  @IsString() @Length(3, 140) title!: string;
  @IsString() @Length(10, 12000) body!: string;
  @IsOptional() @IsString() milestoneId?: string;
}
export class FundingSourceDto {
  @IsString() @Length(2, 140) name!: string;
  @IsEnum(FundingType) type!: FundingType;
  @Matches(MONEY) amount!: string;
  @IsOptional() @IsEnum(FundingSourceStatus) status?: FundingSourceStatus;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
  @IsOptional() @IsDateString() receivedAt?: string;
}
export class ExpenseDto {
  @IsEnum(BudgetCategory) category!: BudgetCategory;
  @IsString() @Length(2, 200) description!: string;
  @Matches(MONEY) amount!: string;
  @IsDateString() spentAt!: string;
  @IsOptional() @IsUrl(URL_OPTS) evidenceUrl?: string;
}
export class ReviewDto {
  @IsIn(['VERIFIED', 'DISPUTED', 'REPORTED']) status!: ExpenseStatus;
}
export class VerifyFundingDto {
  @IsBoolean() verified!: boolean;
}
export class InterestDto {
  @IsEnum(ProjectInterestType) type!: ProjectInterestType;
  @IsString() @Length(10, 3000) message!: string;
}
export class InterestStatusDto {
  @IsIn(['ACCEPTED', 'DECLINED', 'COMPLETED', 'WITHDRAWN']) status!: RequestStatus;
}
export class ModerateDto {
  @IsIn(['APPROVE', 'REJECT', 'ARCHIVE']) decision!: 'APPROVE' | 'REJECT' | 'ARCHIVE';
  @IsOptional() @IsString() @MaxLength(1000) note?: string;
}
