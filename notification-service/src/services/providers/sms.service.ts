import twilio from "twilio";

interface SMSData {
  to: string;
  message: string;
}

export class SMSService {
  private client: twilio.Twilio;
  private fromNumber: string;

  constructor() {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || "";

    if (!accountSid || !authToken || !this.fromNumber) {
      console.warn(
        "⚠️  Twilio credentials not configured. SMS service will use mock mode."
      );
      this.client = {} as any; // Mock client for development
    } else {
      this.client = twilio(accountSid, authToken);
    }
  }

  async sendSMS(data: SMSData): Promise<boolean> {
    try {
      // Ensure phone number is in E.164 format
      const toNumber = this.formatPhoneNumber(data.to);

      console.log(
        `📱 Sending SMS to ${toNumber}: ${data.message.substring(0, 50)}...`
      );

      // Check if we have valid Twilio credentials
      if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN) {
        console.log("📱 [MOCK] SMS would be sent in production");
        return true;
      }

      const message = await this.client.messages.create({
        body: data.message,
        from: this.fromNumber,
        to: toNumber,
      });

      console.log(`✅ SMS sent successfully: ${message.sid}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to send SMS:", error);
      return false;
    }
  }

  async sendBulkSMS(
    messages: SMSData[]
  ): Promise<{ sent: number; failed: number }> {
    let sent = 0;
    let failed = 0;

    for (const message of messages) {
      try {
        const success = await this.sendSMS(message);
        if (success) {
          sent++;
        } else {
          failed++;
        }
      } catch (error) {
        console.error(`Failed to send SMS to ${message.to}:`, error);
        failed++;
      }
    }

    return { sent, failed };
  }

  private formatPhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, "");

    // Add country code if not present (assuming US/+1 for now)
    if (!cleaned.startsWith("1") && cleaned.length === 10) {
      cleaned = "1" + cleaned;
    }

    // Add + prefix for E.164 format
    if (!cleaned.startsWith("+")) {
      cleaned = "+" + cleaned;
    }

    return cleaned;
  }

  async getBalance(): Promise<number | null> {
    try {
      if (!process.env.TWILIO_ACCOUNT_SID) {
        return null;
      }

      const balance = await this.client.balance.fetch();
      return parseFloat(balance.balance);
    } catch (error) {
      console.error("Failed to get SMS balance:", error);
      return null;
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      if (!process.env.TWILIO_ACCOUNT_SID) {
        console.log("📱 SMS service in mock mode - no connection to verify");
        return true;
      }

      // Try to fetch account info to verify connection
      await this.client.api.accounts(process.env.TWILIO_ACCOUNT_SID).fetch();
      console.log("📱 SMS service connection verified");
      return true;
    } catch (error) {
      console.error("📱 SMS service connection failed:", error);
      return false;
    }
  }
}
