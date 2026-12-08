import { Global, Module } from '@nestjs/common';
import { AuditService } from './audit.service';
import { EmailService } from './email.service';
import { NotificationsService } from './notifications.service';
import { ActivityService } from './activity.service';
import { SettingsService } from './settings.service';

@Global()
@Module({
  providers: [AuditService, EmailService, NotificationsService, ActivityService, SettingsService],
  exports: [AuditService, EmailService, NotificationsService, ActivityService, SettingsService],
})
export class PlatformModule {}
