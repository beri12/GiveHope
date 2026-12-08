import { IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateDonationDto {
  @IsString() @IsNotEmpty()
  campaignId!: string;

  @IsInt() @Min(1) @Max(1_000_000)
  amount!: number; // whole currency units

  @IsOptional() @IsInt() @Min(0) @Max(30)
  tipPercent?: number = 0;

  @IsString() @IsNotEmpty() @MaxLength(80)
  donorName!: string;

  @IsEmail()
  donorEmail!: string;

  @IsOptional() @IsBoolean()
  anonymous?: boolean = false;

  @IsOptional() @IsString() @MaxLength(500)
  message?: string;

  @IsOptional() @IsIn(['card', 'paypal', 'apple_pay', 'bank'])
  method?: string = 'card';

  /** Token from the payment provider's client SDK (e.g. Stripe PaymentMethod id). */
  @IsOptional() @IsString()
  paymentToken?: string;
}
