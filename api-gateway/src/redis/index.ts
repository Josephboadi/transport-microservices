import { config } from '@gateway/config';
import Redis from 'ioredis';

const redis = new Redis(config.REDIS_HOST!);
export default redis;
