import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { PrismaModule } from './prisma/prisma.module';
import { PlatformModule } from './platform/platform.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { DonationsModule } from './donations/donations.module';
import { PaymentsModule } from './payments/payments.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { SocialModule } from './social/social.module';
import { VerificationModule } from './verification/verification.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { InnovationsModule } from './innovations/innovations.module';
import { ProjectsModule } from './projects/projects.module';
import { OpportunitiesModule } from './opportunities/opportunities.module';
import { FacilitationModule } from './facilitation/facilitation.module';
import { PartnershipsModule } from './partnerships/partnerships.module';
import { MessagingModule } from './messaging/messaging.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SearchModule } from './search/search.module';
import { AdminModule } from './admin/admin.module';
import { SupportModule } from './support/support.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: Number(process.env.THROTTLE_LIMIT ?? 300) }]),
    PrismaModule,
    PlatformModule,
    AuthModule,
    UsersModule,
    CampaignsModule,
    PaymentsModule,
    DonationsModule,
    NewsletterModule,
    SocialModule,
    VerificationModule,
    OrganizationsModule,
    InnovationsModule,
    ProjectsModule,
    OpportunitiesModule,
    FacilitationModule,
    PartnershipsModule,
    MessagingModule,
    NotificationsModule,
    SearchModule,
    AdminModule,
    SupportModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
