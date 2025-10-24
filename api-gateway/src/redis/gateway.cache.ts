// import { config } from '@gateway/config';
// // import { winstonLogger } from '@josephboadi/joy-jobber-shared';
// import { createClient } from 'redis';
// // import { Logger } from 'winston';

// import redis from "./";
import redis from '@gateway/redis';

// type RedisClient = ReturnType<typeof createClient>;
// // const log: Logger = winstonLogger(`${config.ELASTIC_SEARCH_URL}`, 'gatewayCache', 'debug');

export class GatewayCache {
  //   client: RedisClient;

  constructor() {
    // this.client = createClient({ url: `${config.REDIS_HOST}` });
  }

  //   public async saveUserSelectedCategory(key: string, value: string): Promise<void> {
  //     try {
  //       if (!this.client.isOpen) {
  //         await this.client.connect();
  //       }
  //       await this.client.SET(key, value);
  //     } catch (error) {
  //       // log.log('error', 'GatewayService Cache saveUserSelectedCategory() method error:', error);
  //       console.log('error', error);
  //     }
  //   }

  public async saveLoggedInUserToCache(key: string, value: string) {
    try {
      await redis.set(key, value);
      // if (!this.client.isOpen) {
      //   await this.client.connect();
      // }
      // const index: number | null = await this.client.LPOS(key, value);
      // if (index === null) {
      //   await this.client.LPUSH(key, value);
      //   // log.info(`User ${value} added`);
      // }
      // const response: string[] = await this.client.LRANGE(key, 0, -1);
      // return response;
      let cursor = 0;
      const allData: { [key: string]: string }[] = [];
      do {
        const [newCursor, foundKeys] = await redis.scan(cursor, 'MATCH', '*', 'COUNT', 100);
        cursor = Number(newCursor);

        const values = await Promise.all(foundKeys.map((key) => redis.get(key)));

        for (let i = 0; i < foundKeys.length; i++) {
          const value = values[i];
          if (value !== null) {
            // allData.push({ [foundKeys[i]]: JSON.parse(value.toString()) });
            const userData = JSON.parse(value.toString());
            delete userData.token;
            allData.push({ userdata: userData });
          }
        }
      } while (cursor !== 0);

      return allData;
    } catch (error) {
      // log.log('error', 'GatewayService Cache saveLoggedInUserToCache() method error:', error);
      console.log('error', error);
      return [];
    }
  }

  public async getLoggedInUsersFromCache() {
    try {
      //   if (!this.client.isOpen) {
      //     await this.client.connect();
      //   }
      //   const response: string[] = await this.client.LRANGE(key, 0, -1);
      //   return response;
      let cursor = 0;
      const allData: { [key: string]: string }[] = [];
      do {
        const [newCursor, foundKeys] = await redis.scan(cursor, 'MATCH', '*', 'COUNT', 100);
        cursor = Number(newCursor);

        const values = await Promise.all(foundKeys.map((key) => redis.get(key)));

        for (let i = 0; i < foundKeys.length; i++) {
          const value = values[i];
          if (value !== null) {
            // allData.push({ [foundKeys[i]]: JSON.parse(value.toString()) });
            const userData = JSON.parse(value.toString());
            delete userData.token;
            allData.push({ userdata: userData });
          }
        }
      } while (cursor !== 0);

      return allData;
    } catch (error) {
      // log.log('error', 'GatewayService Cache getLoggedInUsersFromCache() method error:', error);
      console.log('error', error);
      return [];
    }
  }

  public async removeLoggedInUserFromCache(userId: string) {
    try {
      await redis.del(userId);
      // if (!this.client.isOpen) {
      //   await this.client.connect();
      // }
      // await this.client.LREM(key, 1, value);
      // // log.info(`User ${value} removed`);
      // const response: string[] = await this.client.LRANGE(key, 0, -1);
      // return response;
      let cursor = 0;
      const allData: { [key: string]: string }[] = [];
      do {
        const [newCursor, foundKeys] = await redis.scan(cursor, 'MATCH', '*', 'COUNT', 100);
        cursor = Number(newCursor);

        const values = await Promise.all(foundKeys.map((key) => redis.get(key)));

        for (let i = 0; i < foundKeys.length; i++) {
          const value = values[i];
          if (value !== null) {
            // allData.push({ [foundKeys[i]]: JSON.parse(value.toString()) });
            const userData = JSON.parse(value.toString());
            delete userData.token;
            allData.push({ userdata: userData });
          }
        }
      } while (cursor !== 0);

      return allData;
    } catch (error) {
      // log.log('error', 'GatewayService Cache removeLoggedInUserFromCache() method error:', error);
      console.log('error', error);
      return [];
    }
  }
}
