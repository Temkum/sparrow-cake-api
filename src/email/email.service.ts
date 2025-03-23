import { Injectable } from '@nestjs/common';
import axios from 'axios';
import * as nodemailer from 'nodemailer';
import * as fs from 'fs';
import * as handlebars from 'handlebars';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;
  private readonly mailerSendUrl = 'https://api.mailersend.com/v1/email';
  private readonly apiToken = process.env.MAILERSEND_API_KEY || '';
  private readonly senderEmail = process.env.MAILERSEND_FROM_EMAIL || '';

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: 'smtp.mailersend.net',
      port: 587, // or 465 for SSL
      secure: false, // true for 465, false for other ports
      auth: {
        user: 'MS_123456@yourdomain.com', // Your SMTP username
        pass: 'your-smtp-password', // Your SMTP password
      },
    });
  }

  async sendPasswordResetEmail(to: string, resetUrl: string) {
    const templatePath = 'src/templates/password-reset.hbs'; // Path to your template
    const subject = 'Password Reset Request';
    const html = this.compileTemplate(templatePath, { resetUrl });

    const mailOptions = {
      from: 'cakesbysparrow@trial-r6ke4n1xwwygon12.mlsender.net', // Use your test domain
      to,
      subject,
      html,
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      return info;
    } catch (error) {
      console.error('Error sending email: ', error);
      throw error;
    }
  }

  async sendEmail(to: string, subject: string, text: string, html?: string) {
    const mailOptions = {
      from: 'Your Name <no-reply@yourdomain.com>', // Sender address
      to, // Recipient address
      subject, // Email subject
      text, // Plain text body
      html, // HTML body (optional)
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email sent: ', info.messageId);
      return info;
    } catch (error) {
      console.error('Error sending email: ', error);
      throw error;
    }
  }

  // send using api
  async sendEmailWithApi(
    to: string,
    subject: string,
    data: any, // data to be used in the template
  ) {
    const templatePath = 'src/templates/password-reset.hbs'; // Path to your template
    const html = this.compileTemplate(templatePath, data);
    console.log(this.senderEmail);

    const mailData = {
      from: {
        email: this.senderEmail,
        name: 'Nkoke Esther',
      },
      to: [
        {
          email: to,
        },
      ],
      subject,
      html,
    };

    try {
      const response = await axios.post(this.mailerSendUrl, mailData, {
        headers: {
          Authorization: `Bearer ${this.apiToken}`,
          'Content-Type': 'application/json',
        },
      });

      return response.data;
    } catch (error) {
      console.error(
        'Error sending email: ',
        error.response?.data || error.message,
      );
      throw error;
    }
  }

  private compileTemplate(templatePath: string, data: any): string {
    const templateSource = fs.readFileSync(templatePath, 'utf8');
    const template = handlebars.compile(templateSource);
    return template(data);
  }
}
