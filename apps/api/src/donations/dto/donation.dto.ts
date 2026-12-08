import { IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateDonationDto {
  @IsString() @IsNotEmpty()
  campaignId!: string;

  @IsInt() @Min(1) @Max(1_000_000)
  amount!: number; // whole currency units

  @IsOptional() @IsInt() @Min(0) @Max(30)
  tipPercent?: number = 0;

  @IsString() @IsNotEmpty() @MaxLength(80)
  donorName!: string;

  @IsEmail() @MaxLength(254)
  donorEmail!: string;

  @IsOptional() @IsBoolean()
  anonymous?: boolean = false;

  @IsOptional() @IsString() @MaxLength(500)
  message?: string;

  /** Payment provider key (see GET /payments/providers). Defaults to the first enabled provider. */
  @IsOptional() @IsString() @MaxLength(30)
  provider?: string;

  /** Client-generated key; retrying with the same key returns the same checkout instead of charging twice. */
  @IsOptional() @IsString() @Length(8, 100)
  idempotencyKey?: string;

  /** Legacy field from the previous UI; ignored. */
  @IsOptional() @IsIn(['card', 'paypal', 'apple_pay', 'bank'])
  method?: string;
}

export class WithdrawalDto {
  @IsInt() @Min(100)
  amountCents!: number;

  /** Masked destination label only, e.g. "Bank account ••4821". Never full account numbers. */
  @IsString() @Length(3, 80)
  destination!: string;
}

export class ReviewWithdrawalDto {
  @IsIn(['APPROVE', 'REJECT', 'MARK_PAID'])
  action!: 'APPROVE' | 'REJECT' | 'MARK_PAID';

  @IsOptional() @IsString() @MaxLength(500)
  note?: string;
}
