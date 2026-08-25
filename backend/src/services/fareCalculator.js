/**
 * Fare Calculator Service
 * Implements tiered pricing model based on parking duration
 */

class FareCalculator {
  /**
   * Calculate fare based on parking duration in hours
   * @param {number} durationHours - Duration in hours (can be decimal for partial hours)
   * @returns {object} - Fare details with amount and pricing band
   */
  static calculateFare(durationHours) {
    let amount;
    let pricingBand;

    if (durationHours <= 3) {
      amount = 30;
      pricingBand = '0-3 hours';
    } else if (durationHours <= 6) {
      amount = 85;
      pricingBand = '3-6 hours';
    } else {
      amount = 120;
      pricingBand = '6+ hours';
    }

    return {
      amount,
      pricingBand,
      durationHours: Math.ceil(durationHours * 100) / 100 // Round to 2 decimal places
    };
  }

  /**
   * Calculate duration between two timestamps in hours
   * @param {Date} entryTime - Entry timestamp
   * @param {Date} exitTime - Exit timestamp
   * @returns {number} - Duration in hours
   */
  static calculateDuration(entryTime, exitTime) {
    const entry = new Date(entryTime);
    const exit = new Date(exitTime);
    const durationMs = exit - entry;
    const durationHours = durationMs / (1000 * 60 * 60);
    return durationHours;
  }

  /**
   * Calculate fare from entry and exit timestamps
   * @param {Date} entryTime - Entry timestamp
   * @param {Date} exitTime - Exit timestamp
   * @returns {object} - Complete fare calculation details
   */
  static calculateFareFromTimestamps(entryTime, exitTime) {
    const durationHours = this.calculateDuration(entryTime, exitTime);
    const fareDetails = this.calculateFare(durationHours);
    
    return {
      ...fareDetails,
      entryTime,
      exitTime,
      durationFormatted: this.formatDuration(durationHours)
    };
  }

  /**
   * Format duration for display
   * @param {number} durationHours - Duration in hours
   * @returns {string} - Formatted duration string
   */
  static formatDuration(durationHours) {
    const hours = Math.floor(durationHours);
    const minutes = Math.round((durationHours - hours) * 60);
    
    if (hours === 0) {
      return `${minutes} minutes`;
    } else if (minutes === 0) {
      return `${hours} hour${hours > 1 ? 's' : ''}`;
    } else {
      return `${hours} hour${hours > 1 ? 's' : ''} ${minutes} minutes`;
    }
  }
}

module.exports = FareCalculator;
