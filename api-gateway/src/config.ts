import cloudinary from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config({});

// if (process.env.ENABLE_APM === '1') {
//   // eslint-disable-next-line @typescript-eslint/no-require-imports
//   require('elastic-apm-node').start({
//     serviceName: 'spepas-gateway',
//     serverUrl: process.env.ELASTIC_APM_SERVER_URL,
//     secretToken: process.env.ELASTIC_APM_SECRET_TOKEN,
//     environment: process.env.NODE_ENV,
//     active: true,
//     captureBody: 'all',
//     capture_headers: true,
//     // optional: custom context
//     context: {
//       request: {
//         headers: true
//       }
//     },
//     errorOnAbortedRequests: true,
//     captureErrorLogStackTraces: 'always'
//   });
// }

class Config {
  public JWT_TOKEN: string | undefined;
  public GATEWAY_JWT_TOKEN: string | undefined;
  public GATEWAY_KEY: string | undefined;
  public NODE_ENV: string | undefined;
  public SECRET_KEY_ONE: string | undefined;
  public SECRET_KEY_TWO: string | undefined;
  public CLIENT_URL: string | undefined;
  public API_DOCS_URL: string | undefined;
  public AUTH_BASE_URL: string | undefined;
  public USER_BASE_URL: string | undefined;
  public PRODUCT_BASE_URL: string | undefined;
  public ORDER_BASE_URL: string | undefined;
  public DATABASE_BASE_URL: string | undefined;
  public OTP_BASE_URL: string | undefined;
  public USERACTIVITY_BASE_URL: string | undefined;
  public CHAT_BASE_URL: string | undefined;
  public LOCATION_BASE_URL: string | undefined;
  public REDIS_HOST: string | undefined;
  // public ELASTIC_SEARCH_URL: string | undefined;
  public CLOUD_NAME: string | undefined;
  public CLOUD_KEY: string | undefined;
  public CLOUD_SECRET: string | undefined;
  public MESSAGE_BASE_URL: string | undefined;
  public RABBITMQ_ENDPOINT: string | undefined;
  // public BROKER1_URL: string | undefined;
  // public BROKER2_URL: string | undefined;
  // public BROKER3_URL: string | undefined;

  constructor() {
    this.JWT_TOKEN = process.env.JWT_TOKEN || '1234';
    this.GATEWAY_JWT_TOKEN = process.env.GATEWAY_JWT_TOKEN || '1234';
    this.GATEWAY_KEY = process.env.GATEWAY_KEY || '1234';
    this.NODE_ENV = process.env.NODE_ENV || '';
    this.SECRET_KEY_ONE = process.env.SECRET_KEY_ONE || '';
    this.SECRET_KEY_TWO = process.env.SECRET_KEY_TWO || '';
    this.CLIENT_URL = process.env.CLIENT_URL || '';
    this.API_DOCS_URL = process.env.API_DOCS_URL || '';
    this.AUTH_BASE_URL = process.env.AUTH_BASE_URL || '';
    this.USER_BASE_URL = process.env.USER_BASE_URL || '';
    this.PRODUCT_BASE_URL = process.env.PRODUCT_BASE_URL || '';
    this.ORDER_BASE_URL = process.env.ORDER_BASE_URL || '';
    this.DATABASE_BASE_URL = process.env.DATABASE_BASE_URL || '';
    this.OTP_BASE_URL = process.env.OTP_BASE_URL || '';
    this.USERACTIVITY_BASE_URL = process.env.USERACTIVITY_BASE_URL || '';
    this.CHAT_BASE_URL = process.env.CHAT_BASE_URL || '';
    this.LOCATION_BASE_URL = process.env.LOCATION_BASE_URL || '';
    this.REDIS_HOST = process.env.REDIS_HOST || '';
    // this.ELASTIC_SEARCH_URL = process.env.ELASTIC_SEARCH_URL || '';
    this.CLOUD_NAME = process.env.CLOUD_NAME || '';
    this.CLOUD_KEY = process.env.CLOUD_KEY || '';
    this.CLOUD_SECRET = process.env.CLOUD_SECRET || '';
    this.MESSAGE_BASE_URL = process.env.MESSAGE_BASE_URL || '';
    this.RABBITMQ_ENDPOINT = process.env.RABBITMQ_ENDPOINT || '';
    // this.BROKER1_URL = process.env.BROKER1_URL || '';
    // this.BROKER2_URL = process.env.BROKER2_URL || '';
    // this.BROKER3_URL = process.env.BROKER3_URL || '';
  }

  public cloudinaryConfig(): void {
    cloudinary.v2.config({
      cloud_name: this.CLOUD_NAME,
      api_key: this.CLOUD_KEY,
      api_secret: this.CLOUD_SECRET
    });
  }
}

export const config: Config = new Config();
