// import { winstonLogger } from '@gateway/interfaces';
// import { IRBMessageDocument, IRSMessageDocument, IUCMessageDocument } from '@gateway/interfaces/chat.interface';
import { GatewayCache } from '@gateway/redis/gateway.cache';
import { Server, Socket } from 'socket.io';
// import { Server } from 'socket.io';
// import { Logger } from 'winston';
// import { IMessageDocument } from 'src/features/chat/interfaces/chat.interface';

// const log: Logger = winstonLogger(`${config.ELASTIC_SEARCH_URL}`, 'gatewaySocket', 'debug');
// let chatSocketClient: SocketClient;
// let orderSocketClient: SocketClient;

export class SocketIOAppHandler {
  private io: Server;
  private gatewayCache: GatewayCache;

  constructor(io: Server) {
    this.io = io;
    this.gatewayCache = new GatewayCache();
    // this.chatSocketServiceIOConnections();
    // this.orderSocketServiceIOConnections();
  }

  public listen(): void {
    // this.chatSocketServiceIOConnections();
    // this.orderSocketServiceIOConnections();
    this.io.on('connection', async (socket: Socket) => {
      socket.on('getLoggedInUsers', async () => {
        const response = await this.gatewayCache.getLoggedInUsersFromCache();
        this.io.emit('online', response);
      });
      socket.on('loggedInUsers', async (key: string, value: string) => {
        const response = await this.gatewayCache.saveLoggedInUserToCache(key, value);
        this.io.emit('online', response);
      });
      socket.on('removeLoggedInUser', async (userId: string) => {
        const response = await this.gatewayCache.removeLoggedInUserFromCache(userId);
        this.io.emit('online', response);
      });
      // socket.on('category', async (category: string, username: string) => {
      //   await this.gatewayCache.saveUserSelectedCategory(`selectedCategories:${username}`, category);
      // });
    });
  }

  // private chatSocketServiceIOConnections(): void {
  //   chatSocketClient = io(`${config.CHAT_BASE_URL}`, {
  //     transports: ['websocket'],
  //     secure: true
  //   });

  //   chatSocketClient.on('connect', () => {
  //     log.info('ChatService socket connected');
  //   });

  //   chatSocketClient.on('disconnect', (reason: SocketClient.DisconnectReason) => {
  //     log.log('error', 'ChatSocket disconnect reason:', reason);
  //     chatSocketClient.connect();
  //   });

  //   chatSocketClient.on('connect_error', (error: Error) => {
  //     log.log('error', 'ChatService socket connection error:', error);
  //     chatSocketClient.connect();
  //   });

  //   // custom events
  //   chatSocketClient.on('rider buyer message received', (data: IRBMessageDocument) => {
  //     this.io.emit('rider buyer message received', data);
  //   });

  //   chatSocketClient.on('rider buyer message updated', (data: IRBMessageDocument) => {
  //     this.io.emit('rider buyer message updated', data);
  //   });

  //   // custom events
  //   chatSocketClient.on('rider seller message received', (data: IRSMessageDocument) => {
  //     this.io.emit('rider seller message received', data);
  //   });

  //   chatSocketClient.on('rider seller message updated', (data: IRSMessageDocument) => {
  //     this.io.emit('rider seller message updated', data);
  //   });

  //   // custom events
  //   chatSocketClient.on('customer service user profile message received', (data: IUCMessageDocument) => {
  //     this.io.emit('customer service user profile message received', data);
  //   });

  //   chatSocketClient.on('customer service user profile message updated', (data: IUCMessageDocument) => {
  //     this.io.emit('customer service user profile message updated', data);
  //   });
  // }

  // private orderSocketServiceIOConnections(): void {
  //   orderSocketClient = io(`${config.ORDER_BASE_URL}`, {
  //     transports: ['websocket', 'polling'],
  //     secure: true
  //   });

  //   orderSocketClient.on('connect', () => {
  //     log.info('OrderService socket connected');
  //   });

  //   orderSocketClient.on('disconnect', (reason: SocketClient.DisconnectReason) => {
  //     log.log('error', 'OrderSocket disconnect reason:', reason);
  //     orderSocketClient.connect();
  //   });

  //   orderSocketClient.on('connect_error', (error: Error) => {
  //     log.log('error', 'OrderService socket connection error:', error);
  //     orderSocketClient.connect();
  //   });

  //   // custom event
  //   orderSocketClient.on('order notification', (order: IOrderDocument, notification: IOrderNotifcation) => {
  //     this.io.emit('order notification', order, notification);
  //   });
  // }
}
