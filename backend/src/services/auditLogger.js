const AuditLog = require('../models/AuditLog');

/**
 * Audit Logger Service
 * Logs events to MongoDB asynchronously for analytics and audit trail
 */
class AuditLogger {
  /**
   * Log an entry request event
   * @param {object} data - Entry request data
   * @param {number} responseTimeMs - Response time in milliseconds
   */
  static async logEntryRequested(data, responseTimeMs = 0) {
    try {
      const log = new AuditLog({
        eventType: 'ENTRY_REQUESTED',
        payload: data,
        responseTimeMs,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType
      });
      await log.save();
      console.log(`Entry requested: ${data.vehicleNumber} (${data.vehicleType})`);
    } catch (error) {
      console.error('Error logging entry request:', error);
      // Don't throw - logging failures shouldn't break the main flow
    }
  }

  /**
   * Log an exit request event
   * @param {object} data - Exit request data
   * @param {number} responseTimeMs - Response time in milliseconds
   */
  static async logExitRequested(data, responseTimeMs = 0) {
    try {
      const log = new AuditLog({
        eventType: 'EXIT_REQUESTED',
        payload: data,
        responseTimeMs,
        vehicleNumber: data.vehicleNumber || null,
        vehicleType: data.vehicleType || null,
        ticketId: data.ticketId || data.identifier
      });
      await log.save();
      console.log(`Exit requested: ${data.vehicleNumber || data.identifier} (${data.vehicleType || 'unknown'})`);
    } catch (error) {
      console.error('Error logging exit request:', error);
    }
  }

  /**
   * Log a payment completed event (after successful exit)
   * @param {object} data - Payment data
   * @param {number} responseTimeMs - Response time in milliseconds
   */
  static async logPaymentCompleted(data, responseTimeMs = 0) {
    try {
      const log = new AuditLog({
        eventType: 'PAYMENT_COMPLETED',
        payload: data,
        responseTimeMs,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType,
        ticketId: data.ticketId
      });
      await log.save();
      console.log(`Payment completed: ${data.vehicleNumber} (${data.vehicleType}) - ₹${data.amountCharged}`);
    } catch (error) {
      console.error('Error logging payment completion:', error);
    }
  }

  /**
   * Log a rejection due to full parking
   * @param {object} data - Rejection data
   * @param {number} responseTimeMs - Response time in milliseconds
   */
  static async logRejection(data, responseTimeMs = 0) {
    try {
      const log = new AuditLog({
        eventType: 'PARKING_FULL_REJECTED',
        payload: data,
        responseTimeMs,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType
      });
      await log.save();
      console.log(`Rejection logged: ${data.vehicleNumber} (${data.vehicleType}) - Parking Full`);
    } catch (error) {
      console.error('Error logging rejection:', error);
    }
  }

  /**
   * Log slot allocation
   * @param {object} data - Slot allocation data
   */
  static async logSlotAllocation(data) {
    try {
      const log = new AuditLog({
        eventType: 'SLOT_ALLOCATED',
        payload: data,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType,
        ticketId: data.ticketId
      });
      await log.save();
    } catch (error) {
      console.error('Error logging slot allocation:', error);
    }
  }

  /**
   * Log slot freeing
   * @param {object} data - Slot freeing data
   */
  static async logSlotFreed(data) {
    try {
      const log = new AuditLog({
        eventType: 'SLOT_FREED',
        payload: data,
        vehicleNumber: data.vehicleNumber,
        vehicleType: data.vehicleType,
        ticketId: data.ticketId
      });
      await log.save();
    } catch (error) {
      console.error('Error logging slot freeing:', error);
    }
  }

  // Backward compatibility methods - map old event types to new ones
  static async logEntry(data, responseTimeMs = 0) {
    return this.logEntryRequested(data, responseTimeMs);
  }

  static async logExit(data, responseTimeMs = 0) {
    return this.logPaymentCompleted(data, responseTimeMs);
  }

  /**
   * Get recent audit logs
   * @param {number} limit - Number of logs to retrieve
   * @returns {Array} - Array of audit logs
   */
  static async getRecentLogs(limit = 50) {
    try {
      const logs = await AuditLog.find()
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
      return logs;
    } catch (error) {
      console.error('Error getting recent logs:', error);
      return [];
    }
  }

  /**
   * Get logs by event type
   * @param {string} eventType - Event type to filter
   * @param {number} limit - Number of logs to retrieve
   * @returns {Array} - Array of audit logs
   */
  static async getLogsByEventType(eventType, limit = 50) {
    try {
      const logs = await AuditLog.find({ eventType })
        .sort({ timestamp: -1 })
        .limit(limit)
        .lean();
      return logs;
    } catch (error) {
      console.error('Error getting logs by event type:', error);
      return [];
    }
  }

  /**
   * Get analytics data
   * @param {Date} startDate - Start date for analytics
   * @param {Date} endDate - End date for analytics
   * @returns {object} - Analytics data
   */
  static async getAnalytics(startDate, endDate) {
    try {
      const matchStage = {
        timestamp: {
          $gte: startDate,
          $lte: endDate
        }
      };

      const [
        totalEntries,
        totalExits,
        totalRejections,
        vehicleTypeStats,
        revenueData
      ] = await Promise.all([
        AuditLog.countDocuments({ ...matchStage, eventType: 'ENTRY_REQUESTED' }),
        AuditLog.countDocuments({ ...matchStage, eventType: 'EXIT_REQUESTED' }),
        AuditLog.countDocuments({ ...matchStage, eventType: 'PARKING_FULL_REJECTED' }),
        AuditLog.aggregate([
          { $match: { ...matchStage, eventType: 'ENTRY_REQUESTED' } },
          { $group: { _id: '$vehicleType', count: { $sum: 1 } } }
        ]),
        AuditLog.aggregate([
          { $match: { ...matchStage, eventType: 'PAYMENT_COMPLETED' } },
          { $group: { 
            _id: null, 
            totalRevenue: { $sum: '$payload.amountCharged' },
            avgRevenue: { $avg: '$payload.amountCharged' }
          }}
        ])
      ]);

      return {
        totalEntries,
        totalExits,
        totalRejections,
        vehicleTypeStats: vehicleTypeStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        revenue: revenueData[0] || { totalRevenue: 0, avgRevenue: 0 }
      };
    } catch (error) {
      console.error('Error getting analytics:', error);
      return null;
    }
  }
}

module.exports = AuditLogger;
