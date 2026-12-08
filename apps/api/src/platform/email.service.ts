import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type EmailMessage = { to: string; subject: string; text: string };

/**
 * Email delivery adapter. Only the `log` transport is implemented and tested: it writes
 * messages to the server log. Plug a real provider into `send()` (SMTP, SES, Postmark…)
 * before production. SMS/WhatsApp channels can follow the same interface.
 */
@Injectable()
export class EmailService {
  private log = new Logger('Email');
  constructor(private config: ConfigService) {}

  get transport() {
    return this.config.get<string>('EMAIL_TRANSPORT', 'log');
  }

  async send(msg: EmailMessage): Promise<boolean> {
    if (this.transport === 'log') {
      this.log.log(`→ ${msg.to} · ${msg.subject}`);
      return true;
    }
    this.log.warn(`EMAIL_TRANSPORT=${this.transport} is not implemented; message to ${msg.to} not sent`);
    return false;
  }
}
