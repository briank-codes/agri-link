import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly transporter: Transporter | null;
  private readonly from: string | undefined;

  constructor(config: ConfigService) {
    const host = config.get<string>('SMTP_HOST');
    this.from = config.get<string>('MAIL_FROM');

    if (!host) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('SMTP_HOST must be set in production');
      }
      this.transporter = null;
      return;
    }

    const port = Number(config.get<string>('SMTP_PORT') ?? '587');
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASS');
    if (!Number.isInteger(port) || port < 1 || port > 65535 || !user || !pass || !this.from) {
      throw new Error('SMTP configuration is incomplete');
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  async sendPasswordResetEmail(email: string, resetLink: string): Promise<void> {
    const body = `You asked to reset your Agri-Connect password. Use the link below to choose a new one. It expires in 30 minutes. If you did not ask for this, you can ignore this email.\n\n${resetLink}`;

    if (!this.transporter) {
      console.log(`Password reset email to ${email}:\n${body}`);
      return;
    }

    await this.transporter.sendMail({
      from: this.from,
      to: email,
      subject: 'Reset your Agri-Connect password',
      text: body,
    });
  }
}
