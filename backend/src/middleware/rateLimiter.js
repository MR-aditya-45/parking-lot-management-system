const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const { redis } = require('../config/redis');

const createRateLimiter = (windowMs = 60000, max = 500) => {
  return rateLimit({
    store: new RedisStore({
      prefix: 'rate_limit:',
      sendCommand: (...args) => redis.call(...args)
    }),
    windowMs,
    max,
    message: {
      success: false,
      message: 'Too many requests, please try again later'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipFailedRequests: true
  });
};

const entryRateLimiter = createRateLimiter(60000, 500);
const exitRateLimiter = createRateLimiter(60000, 500);
const generalRateLimiter = createRateLimiter(60000, 500);

module.exports = {
  entryRateLimiter,
  exitRateLimiter,
  generalRateLimiter
};