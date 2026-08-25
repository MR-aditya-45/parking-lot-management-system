const { redis } = require('../config/redis');

/**
 * Redis Cache Service
 * Manages slot availability caching and atomic operations
 */
class RedisCache {
  static CACHE_KEY = 'parking:availability';
  static CACHE_TTL = 300; // 5 minutes

  /**
   * Initialize cache with slot availability data
   * @param {object} availability - Slot availability data
   */
  static async initializeCache(availability) {
    try {
      await redis.setex(
        this.CACHE_KEY,
        this.CACHE_TTL,
        JSON.stringify(availability)
      );
      console.log('Redis cache initialized with slot availability');
    } catch (error) {
      console.error('Error initializing Redis cache:', error);
      throw error;
    }
  }

  /**
   * Get slot availability from cache
   * @returns {object|null} - Availability data or null if not cached
   */
  static async getAvailability() {
    try {
      const cached = await redis.get(this.CACHE_KEY);
      if (cached) {
        return JSON.parse(cached);
      }
      return null;
    } catch (error) {
      console.error('Error getting availability from cache:', error);
      return null;
    }
  }

  /**
   * Update slot availability in cache
   * @param {string} vehicleType - Vehicle type (BIKE, CAR, TRUCK)
   * @param {number} available - Available count
   * @param {number} occupied - Occupied count
   */
  static async updateAvailability(vehicleType, available, occupied) {
    try {
      const current = await this.getAvailability();
      if (current) {
        current[vehicleType] = { available, occupied };
        await redis.setex(
          this.CACHE_KEY,
          this.CACHE_TTL,
          JSON.stringify(current)
        );
      }
    } catch (error) {
      console.error('Error updating availability in cache:', error);
      throw error;
    }
  }

  /**
   * Invalidate the entire cache
   */
  static async invalidateCache() {
    try {
      await redis.del(this.CACHE_KEY);
      console.log('Redis cache invalidated');
    } catch (error) {
      console.error('Error invalidating cache:', error);
      throw error;
    }
  }

  /**
   * Atomically decrement available slots for a vehicle type
   * @param {string} vehicleType - Vehicle type
   * @returns {number} - New available count
   */
  static async decrementAvailable(vehicleType) {
    try {
      const key = `parking:available:${vehicleType}`;
      const result = await redis.decr(key);
      return result;
    } catch (error) {
      console.error('Error decrementing available slots:', error);
      throw error;
    }
  }

  /**
   * Atomically increment available slots for a vehicle type
   * @param {string} vehicleType - Vehicle type
   * @returns {number} - New available count
   */
  static async incrementAvailable(vehicleType) {
    try {
      const key = `parking:available:${vehicleType}`;
      const result = await redis.incr(key);
      return result;
    } catch (error) {
      console.error('Error incrementing available slots:', error);
      throw error;
    }
  }

  /**
   * Set initial available slots count
   * @param {string} vehicleType - Vehicle type
   * @param {number} count - Initial count
   */
  static async setInitialAvailable(vehicleType, count) {
    try {
      const key = `parking:available:${vehicleType}`;
      await redis.set(key, count);
    } catch (error) {
      console.error('Error setting initial available slots:', error);
      throw error;
    }
  }

  /**
   * Get available slots count for a vehicle type
   * @param {string} vehicleType - Vehicle type
   * @returns {number|null} - Available count or null
   */
  static async getAvailableCount(vehicleType) {
    try {
      const key = `parking:available:${vehicleType}`;
      const count = await redis.get(key);
      return count ? parseInt(count) : null;
    } catch (error) {
      console.error('Error getting available count:', error);
      return null;
    }
  }

  /**
   * Check if slots are available using Redis as a fast check
   * @param {string} vehicleType - Vehicle type
   * @returns {boolean} - True if available
   */
  static async isAvailable(vehicleType) {
    try {
      const count = await this.getAvailableCount(vehicleType);
      return count !== null && count > 0;
    } catch (error) {
      console.error('Error checking availability:', error);
      return false;
    }
  }

  /**
   * Set rate limit for a key
   * @param {string} key - Rate limit key
   * @param {number} ttl - Time to live in seconds
   * @returns {boolean} - True if set successfully
   */
  static async setRateLimit(key, ttl) {
    try {
      const result = await redis.set(key, '1', 'EX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      console.error('Error setting rate limit:', error);
      return false;
    }
  }

  /**
   * Check rate limit for a key
   * @param {string} key - Rate limit key
   * @returns {boolean} - True if rate limited
   */
  static async isRateLimited(key) {
    try {
      const exists = await redis.exists(key);
      return exists === 1;
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return false;
    }
  }
}

module.exports = RedisCache;
