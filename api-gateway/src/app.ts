import { config } from './config';
// import { redisConnection } from '@gateway/redis/redis.connection';
import express, { Express } from 'express';
import { GatewayServer } from './server';

class Application {
  public initialize(): void {
    config.cloudinaryConfig();
    const app: Express = express();
    const server: GatewayServer = new GatewayServer(app);
    server.start();
    // redisConnection.redisConnect();
  }
}

const application: Application = new Application();
application.initialize();
