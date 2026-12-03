import { Injectable, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as QRCode from 'qrcode';
import { buildTicketReceiptEmail, TicketReceiptData } from './templates/ticket-receipt.template';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST || 'localhost',
    port: parseInt(process.env.MAIL_PORT || '1025', 10),
    secure: false,
    ignoreTLS: true,
  });

  private readonly from =
    process.env.MAIL_FROM || '"Афіша" <no-reply@afisha.local>';

  async onModuleInit() {
    try {
      await this.transporter.verify();
      console.log(
        `[MailService] SMTP готовий: ${process.env.MAIL_HOST || 'localhost'}:${process.env.MAIL_PORT || '1025'}`,
      );
    } catch (error) {
      console.warn(
        `[MailService] SMTP недоступний (${(error as Error).message}). ` +
          'Запустіть Mailpit: docker compose up -d',
      );
    }
  }

  async sendTicketReceipt(data: TicketReceiptData): Promise<string> {
    const qrBuffer = await QRCode.toBuffer(data.qrUrl, {
      type: 'png',
      width: 320,
      margin: 1,
      color: { dark: '#1d2126', light: '#ffffff' },
    });

    const info = await this.transporter.sendMail({
      from: this.from,
      to: data.customerEmail,
      subject: `Бронювання підтверджено — ${data.eventTitle}`,
      html: buildTicketReceiptEmail(data),
      attachments: [
        {
          filename: `ticket-${data.ticketId.slice(0, 8)}.png`,
          content: qrBuffer,
          contentType: 'image/png',
          cid: 'ticket-qr',
        },
      ],
    });

    console.log(
      `[MailService] Лист успішно надіслано на адресу ${data.customerEmail} ` +
        `(Message ID: ${info.messageId})`,
    );

    return info.messageId;
  }
}
