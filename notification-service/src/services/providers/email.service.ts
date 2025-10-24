import nodemailer from "nodemailer";

interface EmailData {
  to: string;
  subject: string;
  message: string;
  template?: string;
  data?: any;
}

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Create transporter based on configuration
    this.transporter = this.createTransporter();
  }

  private createTransporter(): nodemailer.Transporter {
    const emailProvider = process.env.EMAIL_PROVIDER || "smtp";

    switch (emailProvider) {
      case "sendgrid":
        return nodemailer.createTransport({
          host: "smtp.sendgrid.net",
          port: 587,
          secure: false,
          auth: {
            user: "apikey",
            pass: process.env.SENDGRID_API_KEY,
          },
        });

      case "gmail":
        return nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: process.env.GMAIL_USER,
            pass: process.env.GMAIL_APP_PASSWORD,
          },
        });

      case "smtp":
      default:
        return nodemailer.createTransport({
          host: process.env.SMTP_HOST || "localhost",
          port: parseInt(process.env.SMTP_PORT || "587"),
          secure: process.env.SMTP_SECURE === "true",
          auth: process.env.SMTP_USER
            ? {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASSWORD,
              }
            : undefined,
        });
    }
  }

  async sendEmail(data: EmailData): Promise<boolean> {
    try {
      console.log(`📧 Sending email to ${data.to}: ${data.subject}`);

      // Get email template
      const template = this.getEmailTemplate(data.template || "default", data);

      const mailOptions: nodemailer.SendMailOptions = {
        from: process.env.EMAIL_FROM || "noreply@transportapp.com",
        to: data.to,
        subject: template.subject,
        text: template.text,
        html: template.html,
      };

      const result = await this.transporter.sendMail(mailOptions);

      console.log(`Email sent successfully: ${result.messageId}`);
      return true;
    } catch (error) {
      console.error("Failed to send email:", error);
      return false;
    }
  }

  async sendBulkEmails(
    emails: EmailData[]
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    for (const email of emails) {
      try {
        const success = await this.sendEmail(email);
        if (success) {
          sent++;
        } else {
          failed++;
        }
      } catch (error) {
        console.error(`Failed to send email to ${email.to}:`, error);
        failed++;
      }
    }

    return { sent, failed };
  }

  private getEmailTemplate(
    templateName: string,
    data: EmailData
  ): EmailTemplate {
    const templates: Record<string, (data: EmailData) => EmailTemplate> = {
      default: (data) => ({
        subject: data.subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>${data.subject}</h2>
            <div style="white-space: pre-wrap;">${data.message}</div>
            <hr style="margin: 20px 0;">
            <p style="color: #666; font-size: 12px;">
              This is an automated message from Transport App.
            </p>
          </div>
        `,
        text: `${data.subject}\n\n${data.message}\n\n---\nTransport App`,
      }),

      "booking-confirmed": (data) => ({
        subject: "Booking Confirmed - Transport App",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Booking Confirmed!</h2>
            <p>Dear ${data.data?.firstName || "Passenger"},</p>
            <p>Your booking has been confirmed with the following details:</p>
            <div style="background: #f5f5f5; padding: 15px; margin: 15px 0; border-radius: 5px;">
              <p><strong>Trip Code:</strong> ${data.data?.tripCode}</p>
              <p><strong>Route:</strong> ${data.data?.routeName}</p>
              <p><strong>Pickup:</strong> ${data.data?.pickupLocation}</p>
              <p><strong>Drop-off:</strong> ${data.data?.dropoffLocation}</p>
              <p><strong>Verification Code:</strong> <span style="font-size: 18px; font-weight: bold; color: #007bff;">${
                data.data?.verificationCode
              }</span></p>
            </div>
            <p>Please arrive at the pickup location 15 minutes before departure time.</p>
            <p>Thank you for choosing Transport App!</p>
          </div>
        `,
        text: `Booking Confirmed!\n\nDear ${
          data.data?.firstName || "Passenger"
        },\n\nYour booking has been confirmed.\n\nTrip Code: ${
          data.data?.tripCode
        }\nRoute: ${data.data?.routeName}\nPickup: ${
          data.data?.pickupLocation
        }\nDrop-off: ${data.data?.dropoffLocation}\nVerification Code: ${
          data.data?.verificationCode
        }\n\nPlease arrive 15 minutes early.\n\nThank you for choosing Transport App!`,
      }),

      "password-reset": (data) => ({
        subject: "Password Reset - Transport App",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Password Reset Request</h2>
            <p>You requested a password reset for your Transport App account.</p>
            <p>Click the link below to reset your password:</p>
            <div style="text-align: center; margin: 20px 0;">
              <a href="${data.data?.resetLink}" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
            </div>
            <p>This link will expire in 15 minutes for security reasons.</p>
            <p>If you didn't request this reset, please ignore this email.</p>
          </div>
        `,
        text: `Password Reset Request\n\nYou requested a password reset for your Transport App account.\n\nReset Link: ${data.data?.resetLink}\n\nThis link expires in 15 minutes.\n\nIf you didn't request this, ignore this email.`,
      }),

      "trip-assigned": (data) => ({
        subject: "New Trip Assigned - Transport App",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>New Trip Assigned</h2>
            <p>Dear Driver,</p>
            <p>You have been assigned to a new trip:</p>
            <div style="background: #f5f5f5; padding: 15px; margin: 15px 0; border-radius: 5px;">
              <p><strong>Trip Code:</strong> ${data.data?.tripCode}</p>
              <p><strong>Route:</strong> ${data.data?.routeName}</p>
              <p><strong>Date:</strong> ${data.data?.scheduledDate}</p>
              <p><strong>Departure Time:</strong> ${data.data?.departureTime}</p>
            </div>
            <p>Please check your driver app for more details and route information.</p>
          </div>
        `,
        text: `New Trip Assigned\n\nDear Driver,\n\nTrip Code: ${data.data?.tripCode}\nRoute: ${data.data?.routeName}\nDate: ${data.data?.scheduledDate}\nDeparture: ${data.data?.departureTime}\n\nCheck your driver app for details.`,
      }),
    };

    return templates[templateName]
      ? templates[templateName](data)
      : templates.default(data);
  }

  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log("Email service connection verified");
      return true;
    } catch (error) {
      console.error("Email service connection failed:", error);
      return false;
    }
  }
}
