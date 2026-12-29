import winston from 'winston';
import { env } from '@config/env';

const fmt = winston.format.printf(({ level, message, timestamp, scope }) =>
  `${timestamp} [${level.toUpperCase()}]${scope ? ` [${scope}]` : ''} ${message}`);

/** Logger dùng chung: console + logs/e2e.log. */
export const rootLogger = winston.createLogger({
  level: env.logLevel,
  format: winston.format.combine(winston.format.timestamp({ format: 'HH:mm:ss.SSS' }), fmt),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/e2e.log' }),
  ],
});

export type Logger = winston.Logger;
export const getLogger = (scope: string): Logger => rootLogger.child({ scope });
