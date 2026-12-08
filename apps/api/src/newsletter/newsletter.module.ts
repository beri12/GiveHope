import { Body, Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

class SubscribeDto {
  @IsEmail()
  email!: string;
}

@ApiTags('newsletter')
@Controller('newsletter')
export class NewsletterController {
  constructor(private prisma: PrismaService) {}

  @Post() @HttpCode(200)
  async subscribe(@Body() dto: SubscribeDto) {
    const email = dto.email.toLowerCase();
    await this.prisma.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: {} });
    return { ok: true };
  }
}

@Module({ controllers: [NewsletterController] })
export class NewsletterModule {}
