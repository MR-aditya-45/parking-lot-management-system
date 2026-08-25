const ParkingService = require('../services/parkingService');
const AuditLogger = require('../services/auditLogger');
const { entrySchema, exitSchema, ticketQuerySchema } = require('../utils/validation');

/**
 * Parking Controller
 * Handles HTTP requests for parking operations
 */
class ParkingController {
  /**
   * Handle vehicle entry
   */
  static async enter(req, res) {
    try {
      // Validate input
      const validatedData = entrySchema.parse(req.body);
      
      const result = await ParkingService.enterParking(
        validatedData.vehicleNumber,
        validatedData.vehicleType
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        res.status(409).json(result);
      }
    } catch (error) {
      if (error.name === 'ZodError') {
        res.status(400).json({ 
          success: false, 
          message: 'Validation error', 
          errors: error.errors 
        });
      } else {
        console.error('Error in enter controller:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Internal server error' 
        });
      }
    }
  }

  /**
   * Handle vehicle exit
   */
  static async exit(req, res) {
    try {
      // Validate input
      const validatedData = exitSchema.parse(req.body);
      
      const result = await ParkingService.exitParking(
        validatedData.identifier,
        validatedData.identifierType
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        res.status(404).json(result);
      }
    } catch (error) {
      if (error.name === 'ZodError') {
        res.status(400).json({ 
          success: false, 
          message: 'Validation error', 
          errors: error.errors 
        });
      } else {
        console.error('Error in exit controller:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Internal server error' 
        });
      }
    }
  }

  /**
   * Get current availability
   */
  static async getAvailability(req, res) {
    try {
      const availability = await ParkingService.getAvailability();
      res.status(200).json({ success: true, availability });
    } catch (error) {
      console.error('Error getting availability:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  /**
   * Get slot details
   */
  static async getSlotDetails(req, res) {
    try {
      const slots = await ParkingService.getSlotDetails();
      res.status(200).json({ success: true, slots });
    } catch (error) {
      console.error('Error getting slot details:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  /**
   * Get ticket details
   */
  static async getTicket(req, res) {
    try {
      const validatedData = ticketQuerySchema.parse(req.params);
      
      const ticket = await ParkingService.getTicket(validatedData.ticketNumber);
      
      if (ticket) {
        res.status(200).json({ success: true, ticket });
      } else {
        res.status(404).json({ 
          success: false, 
          message: 'Ticket not found' 
        });
      }
    } catch (error) {
      if (error.name === 'ZodError') {
        res.status(400).json({ 
          success: false, 
          message: 'Validation error', 
          errors: error.errors 
        });
      } else {
        console.error('Error getting ticket:', error);
        res.status(500).json({ 
          success: false, 
          message: 'Internal server error' 
        });
      }
    }
  }

  /**
   * Get recent audit logs
   */
  static async getAuditLogs(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 50;
      const logs = await AuditLogger.getRecentLogs(limit);
      res.status(200).json({ success: true, logs });
    } catch (error) {
      console.error('Error getting audit logs:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }

  /**
   * Get analytics data
   */
  static async getAnalytics(req, res) {
    try {
      const startDate = new Date(req.query.startDate || Date.now() - 24 * 60 * 60 * 1000);
      const endDate = new Date(req.query.endDate || Date.now());
      
      const analytics = await AuditLogger.getAnalytics(startDate, endDate);
      
      if (analytics) {
        res.status(200).json({ success: true, analytics });
      } else {
        res.status(500).json({ 
          success: false, 
          message: 'Error retrieving analytics' 
        });
      }
    } catch (error) {
      console.error('Error getting analytics:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Internal server error' 
      });
    }
  }
}

module.exports = ParkingController;
