// import { winstonLogger } from '@josephboadi/joy-jobber-shared';
// import { config } from '@users/config';
// import { createConnection } from '@users/queues/connection';
// import { config } from '@gateway/config';
// import { winstonLogger } from '@gateway/interfaces';
import { createConnection } from '@gateway/queues/connection';
import { Channel } from 'amqplib';
// import { Logger } from 'winston';

// const log: Logger = winstonLogger(`${config.ELASTIC_SEARCH_URL}`, 'usersServiceProducer', 'debug');

const publishDirectMessage = async (
  channel: Channel,
  exchangeName: string,
  routingKey: string,
  message: string,
  logMessage: string
): Promise<void> => {
  try {
    if (!channel) {
      channel = (await createConnection()) as Channel;
    }
    await channel.assertExchange(exchangeName, 'direct');
    channel.publish(exchangeName, routingKey, Buffer.from(message));
    // log.info(logMessage);
    console.log(logMessage);
  } catch (error) {
    // log.log('error', 'GatewayService publishDirectMessage() method error:', error);
    console.log('error', 'GatewayService publishDirectMessage() method error:', error);
  }
};

export { publishDirectMessage };
