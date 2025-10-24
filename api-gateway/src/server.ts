import http from 'http';

import { config } from '@gateway/config';
// import { elasticSearch } from '@gateway/elasticsearch';
// import { CustomError, IErrorResponse, winstonLogger } from '@gateway/interfaces';
// import { appRoutes } from '@gateway/routes';
// import { axiosAuthInstance, axiosDatabaseInstance } from '@gateway/services/api/auth.service';
import { SocketIOAppHandler } from '@gateway/sockets/socket';
import rateLimit from 'express-rate-limit';
// import { CustomError, IErrorResponse } from '@gateway/interfaces';
// import { axiosOrderInstance } from '@gateway/services/api/order.service';
// import { axiosOtpInstance } from '@gateway/services/api/otp.service';
// import { axiosProductInstance } from '@gateway/services/api/product.service';
// import { axiosUserAuthInstance, axiosUserInstance } from '@gateway/services/api/user.service';
// import { setupSwagger } from '@gateway/swagger';
// import { createAdapter } from '@socket.io/redis-adapter';
import { isAxiosError } from 'axios';
import compression from 'compression';
import cookieSession from 'cookie-session';
import cors from 'cors';
import express, { Application, NextFunction, Request, Response, json, urlencoded } from 'express';
// import 'express-async-errors';
// import session from 'express-session';
// import connectToKafka from '@gateway/kafka/connection';
// import { axiosUserActivityInstance } from '@gateway/services/api/useractivity.service';
import { Channel } from 'amqplib';
// import apm from 'elastic-apm-node';
import helmet from 'helmet';
import hpp from 'hpp';
import { StatusCodes } from 'http-status-codes';
// import { createClient } from 'redis';
// import { axiosChatInstance } from '@gateway/services/api/chat.service';
// import requestIp from 'request-ip';
import { Server } from 'socket.io';
// import { Logger } from 'winston';
import { createConnection } from './queues/connection';
// import { Channel } from 'amqplib';
// import { createConnection } from 'queues/connection';

const SERVER_PORT = 4000;
const DEFAULT_ERROR_CODE = 500;
// const log: Logger = winstonLogger(`${config.ELASTIC_SEARCH_URL}`, 'apiGatewayServer', 'debug');
export let socketIO: Server;
export let userActivityChannel: Channel;

export class GatewayServer {
  private app: Application;

  constructor(app: Application) {
    this.app = app;
  }

  public start(): void {
    this.securityMiddleware(this.app);
    this.standardMiddleware(this.app);
    // this.swaggerSettingsMiddleware(this.app);
    this.routesMiddleware(this.app);
    this.startQueues();
    // this.startElasticSearch();
    // this.startkafka();
    this.errorHandler(this.app);
    this.startServer(this.app);
  }

  private securityMiddleware(app: Application): void {
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));
    app.set('trust proxy', true);
    // app.use(
    //   session({
    //     secret: `${config.SECRET_KEY_ONE}`,
    //     resave: false,
    //     saveUninitialized: false,
    //     cookie: {
    //       httpOnly: true,
    //       secure: process.env.NODE_ENV === 'production',
    //       sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
    //     }
    //   })
    // );

    app.use(
      cookieSession({
        name: 'session',
        keys: [`${config.SECRET_KEY_ONE}`, `${config.SECRET_KEY_TWO}`],
        maxAge: 24 * 7 * 3600000,
        httpOnly: true,
        secure: config.NODE_ENV === 'production', // Secure only in production
        sameSite: config.NODE_ENV === 'production' ? 'none' : 'lax' // 'none' allows cross-site cookies over HTTPS
        // secure: config.NODE_ENV !== 'development',
        // ...(config.NODE_ENV !== 'development' && {
        //   sameSite: 'none'
        // })
      })
    );
    app.use(hpp());
    app.use(helmet());
    app.use(
      cors({
        // origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        //   if (!origin) {
        //     callback(null, true);
        //     return;
        //   }
        //   if ([config.CLIENT_URL].includes(origin)) {
        //     callback(null, true);
        //   }
        //   if ([config.API_DOCS_URL].includes(origin)) {
        //     callback(null, true);
        //   } else {
        //     callback(new Error('Not allowed by CORS'), false);
        //   }
        // },
        origin: [
          `${config.CLIENT_URL}`,
          `${config.API_DOCS_URL}`,
          'http://localhost:3000',
          'http://localhost:4000',
          'https://api.spepas.com',
          'https://admin.spepas.com',
          'https://spepas.com',
          'http://localhost:5173'
        ],
        // origin: '*',
        credentials: true,
        methods: ['POST', 'GET', 'PUT', 'DELETE', 'OPTIONS']
      })
    );

    // app.use((_req: Request, res: Response, next: NextFunction) => {
    //   res.setHeader(
    //     'Content-Security-Policy',
    //     'default-src * data: blob: "unsafe-inline" "unsafe-eval"; img-src * data: blob:; style-src * "unsafe-inline"; script-src * "unsafe-inline" "unsafe-eval"'
    //   );
    //   next();
    // });

    // app.use((req: Request, _res: Response, next: NextFunction) => {
    // console.error(`[ERROR] No route matched: ${req.method} ${req.url}`);
    // console.log(req.session, 'Server Session data=====================================');
    // if (req?.session?.jwt) {
    // axiosAuthInstance.defaults.headers['Authorization'] = `Bearer ${req.session?.jwt}`;
    // axiosOtpInstance.defaults.headers['Authorization'] = `Bearer ${req.session?.jwt}`;
    // axiosAuthInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosAuthInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosDatabaseInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosDatabaseInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosUserAuthInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosUserAuthInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosUserInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosUserInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosProductInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosProductInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosOrderInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosOrderInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosOtpInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosOtpInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosUserActivityInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosUserActivityInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // axiosChatInstance.defaults.headers['session_token'] = req?.session?.jwt || '';
    // axiosChatInstance.defaults.headers['refresh_token'] = req?.session?.refresh_token || '';
    // // }
    // next();
    // });

    app.get('/client-ip', async (req, res) => {
      const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress;
      res.json({ ip });
    });

    // Apply rate limiting
    const dynamicLimiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: (req: Request) => (req.session ? 150 : 100),
      message: { error: 'Too many requests, please try again later' },
      standardHeaders: true,
      legacyHeaders: true,
      keyGenerator: (req: Request) => req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || ''
    });

    // Custom middleware to conditionally apply the limiter
    const conditionalLimiter = (req: Request, res: Response, next: NextFunction) => {
      const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress;
      // Only apply rate limiting if IP is not whitelisted
      const lip = ip?.split(':')[2];

      if (lip !== 'ffff') {
        return dynamicLimiter(req, res, next); // ✅ Safe and correct
      }

      next(); // Skip limiter for whitelisted IP
    };

    app.use(conditionalLimiter);
  }

  // private swaggerSettingsMiddleware(app: Application): void {
  //   setupSwagger(app);
  // }

  private standardMiddleware(app: Application): void {
    app.use(compression());
    app.use(json({ limit: '200mb' }));
    app.use(urlencoded({ extended: true, limit: '200mb' }));
  }

  private routesMiddleware(app: Application): void {
    // Simple login route
    app.post('/api/v1/login', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.AUTH_BASE_URL || 'http://localhost:3001');
        const response = await axiosService.axios.post('/login', req.body);
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Login proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });

    // Locations routes
    app.get('/api/v1/locations', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.LOCATION_BASE_URL || 'http://localhost:3005');
        const response = await axiosService.axios.get('/locations', { params: req.query });
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Locations proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });

    app.get('/api/v1/locations/:id', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.LOCATION_BASE_URL || 'http://localhost:3005');
        const response = await axiosService.axios.get(`/locations/${req.params.id}`);
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Location by ID proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });

    app.post('/api/v1/locations', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.LOCATION_BASE_URL || 'http://localhost:3005');
        const response = await axiosService.axios.post('/locations', req.body);
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Create location proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });

    app.put('/api/v1/locations/:id', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.LOCATION_BASE_URL || 'http://localhost:3005');
        const response = await axiosService.axios.put(`/locations/${req.params.id}`, req.body);
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Update location proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });

    app.delete('/api/v1/locations/:id', async (req, res) => {
      try {
        const axiosService = new AxiosService(config.LOCATION_BASE_URL || 'http://localhost:3005');
        const response = await axiosService.axios.delete(`/locations/${req.params.id}`);
        res.status(response.status).json(response.data);
      } catch (error: any) {
        console.error('Delete location proxy error:', error);
        if (error.response) {
          res.status(error.response.status).json(error.response.data);
        } else {
          res.status(500).json({ success: false, error: { message: 'Internal server error' } });
        }
      }
    });
  }

  // private startElasticSearch(): void {
  //   elasticSearch.checkConnection();
  // }

  // private async startkafka(): Promise<void> {
  //   await connectToKafka();
  // }

  private errorHandler(app: Application): void {
    app.use('*', (req: Request, res: Response, next: NextFunction) => {
      const fullUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
      // log.log('error', `${fullUrl} endpoint does not exist.`, '');
      console.log('error', `${fullUrl} endpoint does not exist.`, '');
      res.status(StatusCodes.NOT_FOUND).json({ message: 'The endpoint called does not exist.' });
      next();
    });

    app.use((error: any, _req: Request, res: Response, next: NextFunction) => {
      if (error) {
        // log.log('error', `GatewayService ${error.comingFrom}:`, error);
        res.status(error.statusCode).json(error.serializeErrors());
      }

      if (isAxiosError(error)) {
        // log.log('error', `GatewayService Axios Error - ${error?.response?.data?.comingFrom}:`, error);
        res.status(error?.response?.data?.statusCode ?? DEFAULT_ERROR_CODE).json({ message: error ?? 'Error occurred.' });
        // .status(error?.response?.data?.statusCode ?? DEFAULT_ERROR_CODE)
        // .json({ message: error?.response?.data?.message ?? 'Error occurred.' });
      }

      next();
    });
  }

  startQueues = async (): Promise<void> => {
    userActivityChannel = (await createConnection()) as Channel;
  };
  // private async startQueues(): Promise<void> {
  //   const userChannel: Channel = (await createConnection()) as Channel;
  //   await consumeBuyerDirectMessage(userChannel);
  //   await consumeSellerDirectMessage(userChannel);
  //   await consumeReviewFanoutMessages(userChannel);
  //   await consumeSeedGigDirectMessages(userChannel);
  // }

  private async startServer(app: Application): Promise<void> {
    try {
      const httpServer: http.Server = new http.Server(app);
      const socketIO: Server = await this.createSocketIO(httpServer);
      this.startHttpServer(httpServer);
      this.socketIOConnections(socketIO);
    } catch (error) {
      // log.log('error', 'GatewayService startServer() error method:', error);
      console.log('error', 'GatewayService startServer() error method:', error);
      console.log('error', error);
    }
  }

  private async createSocketIO(httpServer: http.Server): Promise<Server> {
    const io: Server = new Server(httpServer, {
      cors: {
        origin: [
          `${config.CLIENT_URL}`,
          `${config.API_DOCS_URL}`,
          'http://localhost:3000',
          'http://localhost:4000',
          'https://api.spepas.com',
          'https://admin.spepas.com',
          'https://spepas.com',
          'http://localhost:5173'
        ],
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
      }
    });
    // const pubClient = createClient({ url: config.REDIS_HOST });
    // const subClient = pubClient.duplicate();
    // await Promise.all([pubClient.connect(), subClient.connect()]);
    // io.adapter(createAdapter(pubClient, subClient));
    socketIO = io;
    return io;
  }

  private async startHttpServer(httpServer: http.Server): Promise<void> {
    try {
      // log.info(`Gateway server has started with process id ${process.pid}`);
      console.log(`Gateway server has started with process id ${process.pid}`);
      httpServer.listen(SERVER_PORT, () => {
        console.log(`Gateway server running on port ${SERVER_PORT}`);
      });
    } catch (error) {
      // log.log('error', 'GatewayService startServer() error method:', error);
      console.log('error', error);
    }
  }

  private socketIOConnections(io: Server): void {
    const socketIoApp = new SocketIOAppHandler(io);
    socketIoApp.listen();
  }
}
