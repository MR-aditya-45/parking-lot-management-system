const { pool } = require('../config/database');
const { redlock } = require('../config/redis');
const FareCalculator = require('./fareCalculator');
const AuditLogger = require('./auditLogger');
const RedisCache = require('./redisCache');

/**
 * Parking Service
 * Core business logic with concurrency-safe transaction handling
 */
class ParkingService {
  static SLOT_CAPACITIES = {
    BIKE: 5,
    CAR: 5,
    TRUCK: 2
  };

  /**
   * Enter parking lot with concurrency-safe slot allocation
   * @param {string} vehicleNumber - Vehicle registration number
   * @param {string} vehicleType - Vehicle type (BIKE, CAR, TRUCK)
   * @returns {object} - Ticket information or error
   */
  static async enterParking(vehicleNumber, vehicleType) {
    const startTime = Date.now();

    // Validate vehicle type
    if (!this.SLOT_CAPACITIES[vehicleType]) {
      return { success: false, message: 'Invalid vehicle type' };
    }

    // Log entry request
    AuditLogger.logEntryRequested({
      vehicleNumber,
      vehicleType,
      timestamp: new Date()
    }).catch(() => {});

    // Fast check using Redis cache
    try {
      const isAvailable = await RedisCache.isAvailable(vehicleType);
      if (!isAvailable) {
        AuditLogger.logRejection({
          vehicleNumber,
          vehicleType,
          reason: 'Redis cache check: Parking Full'
        }, Date.now() - startTime).catch(() => {});
        return { success: false, message: 'Parking Full' };
      }
    } catch (e) {
      // Continue to DB fallback if cache is unreachable
    }

    // Acquire distributed lock with short TTL (2000ms)
    const lockKey = `parking:lock:${vehicleType}`;
    let lock = null;
    try {
      lock = await redlock.acquire([lockKey], 2000);
    } catch (lockError) {
      AuditLogger.logRejection({
        vehicleNumber,
        vehicleType,
        reason: 'Lock contention / Parking Full'
      }, Date.now() - startTime).catch(() => {});
      return { success: false, message: 'Parking Full' };
    }

    const client = await pool.connect();
    let inTransaction = false;

    try {
      await client.query('BEGIN');
      inTransaction = true;

      // PostgreSQL Row-Level Lock with FOR UPDATE SKIP LOCKED
      const slotQuery = `
        SELECT id, slot_number 
        FROM slots 
        WHERE vehicle_type = $1 AND is_occupied = FALSE 
        ORDER BY slot_number ASC
        LIMIT 1 
        FOR UPDATE SKIP LOCKED
      `;
      
      const slotResult = await client.query(slotQuery, [vehicleType]);
      
      if (slotResult.rows.length === 0) {
        await client.query('ROLLBACK');
        inTransaction = false;
        
        await RedisCache.updateAvailability(vehicleType, 0, this.SLOT_CAPACITIES[vehicleType]).catch(() => {});
        
        AuditLogger.logRejection({
          vehicleNumber,
          vehicleType,
          reason: 'No available slots'
        }, Date.now() - startTime).catch(() => {});
        
        return { success: false, message: 'Parking Full' };
      }

      const slot = slotResult.rows[0];
      const ticketNumber = this.generateTicketNumber();
      const entryTime = new Date();

      // Create ticket
      const ticketQuery = `
        INSERT INTO tickets (ticket_number, vehicle_number, vehicle_type, slot_id, entry_time, status)
        VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
        RETURNING id, ticket_number, entry_time
      `;
      
      const ticketResult = await client.query(ticketQuery, [
        ticketNumber,
        vehicleNumber,
        vehicleType,
        slot.id,
        entryTime
      ]);

      // Mark slot occupied
      const updateSlotQuery = `
        UPDATE slots 
        SET is_occupied = TRUE 
        WHERE id = $1
      `;
      await client.query(updateSlotQuery, [slot.id]);

      await client.query('COMMIT');
      inTransaction = false;

      // Update Redis cache
      await RedisCache.decrementAvailable(vehicleType).catch(() => {});

      const ticket = ticketResult.rows[0];
      
      AuditLogger.logEntry({
        vehicleNumber,
        vehicleType,
        ticketId: ticket.ticket_number,
        slotNumber: slot.slot_number,
        entryTime: ticket.entry_time
      }, Date.now() - startTime).catch(() => {});

      AuditLogger.logSlotAllocation({
        vehicleNumber,
        vehicleType,
        ticketId: ticket.ticket_number,
        slotId: slot.id,
        slotNumber: slot.slot_number
      }).catch(() => {});

      return {
        success: true,
        ticket: {
          id: ticket.id,
          ticketNumber: ticket.ticket_number,
          vehicleNumber,
          vehicleType,
          slotNumber: slot.slot_number,
          entryTime: ticket.entry_time
        }
      };

    } catch (error) {
      if (inTransaction) {
        await client.query('ROLLBACK').catch(() => {});
      }
      console.error('Error in enterParking transaction:', error);
      
      AuditLogger.logRejection({
        vehicleNumber,
        vehicleType,
        reason: error.message
      }, Date.now() - startTime).catch(() => {});
      
      return { success: false, message: 'Internal server error' };
    } finally {
      client.release();
      if (lock) {
        try {
          await lock.release();
        } catch (releaseError) {
          // Ignore if lock expired naturally
        }
      }
    }
  }

  /**
   * Exit parking lot and calculate fare
   * @param {string} identifier - Ticket ID or vehicle number
   * @param {string} identifierType - 'ticketId' or 'vehicleNumber'
   * @returns {object} - Billing information or error
   */
  static async exitParking(identifier, identifierType = 'ticketId') {
    const startTime = Date.now();
    const client = await pool.connect();
    let inTransaction = false;

    try {
      AuditLogger.logExitRequested({
        identifier,
        identifierType,
        timestamp: new Date()
      }).catch(() => {});

      await client.query('BEGIN');
      inTransaction = true;

      let ticketQuery;
      if (identifierType === 'ticketId' || identifierType === 'TICKET') {
        ticketQuery = `
          SELECT t.*, s.slot_number, s.vehicle_type as slot_vehicle_type
          FROM tickets t
          INNER JOIN slots s ON t.slot_id = s.id
          WHERE t.ticket_number = $1 AND t.status = 'ACTIVE'
          FOR UPDATE
        `;
      } else {
        ticketQuery = `
          SELECT t.*, s.slot_number, s.vehicle_type as slot_vehicle_type
          FROM tickets t
          INNER JOIN slots s ON t.slot_id = s.id
          WHERE t.vehicle_number = $1 AND t.status = 'ACTIVE'
          ORDER BY t.entry_time DESC
          LIMIT 1
          FOR UPDATE
        `;
      }

      const ticketResult = await client.query(ticketQuery, [identifier]);
      
      if (ticketResult.rows.length === 0) {
        await client.query('ROLLBACK');
        inTransaction = false;
        return { success: false, message: 'Active ticket not found' };
      }

      const ticket = ticketResult.rows[0];
      const exitTime = new Date();

      const fareDetails = FareCalculator.calculateFareFromTimestamps(
        ticket.entry_time,
        exitTime
      );

      const updateTicketQuery = `
        UPDATE tickets 
        SET exit_time = $1, amount_charged = $2, status = 'COMPLETED'
        WHERE id = $3
      `;
      await client.query(updateTicketQuery, [
        exitTime,
        fareDetails.amount,
        ticket.id
      ]);

      if (ticket.slot_id) {
        const updateSlotQuery = `
          UPDATE slots 
          SET is_occupied = FALSE 
          WHERE id = $1
        `;
        await client.query(updateSlotQuery, [ticket.slot_id]);
        await RedisCache.incrementAvailable(ticket.slot_vehicle_type).catch(() => {});

        AuditLogger.logSlotFreed({
          vehicleNumber: ticket.vehicle_number,
          vehicleType: ticket.vehicle_type,
          ticketId: ticket.ticket_number,
          slotId: ticket.slot_id,
          slotNumber: ticket.slot_number
        }).catch(() => {});
      }

      await client.query('COMMIT');
      inTransaction = false;

      AuditLogger.logPaymentCompleted({
        vehicleNumber: ticket.vehicle_number,
        vehicleType: ticket.vehicle_type,
        ticketId: ticket.ticket_number,
        entryTime: ticket.entry_time,
        exitTime,
        amountCharged: fareDetails.amount,
        duration: fareDetails.durationFormatted
      }, Date.now() - startTime).catch(() => {});

      return {
        success: true,
        billing: {
          ticketNumber: ticket.ticket_number,
          vehicleNumber: ticket.vehicle_number,
          vehicleType: ticket.vehicle_type,
          slotNumber: ticket.slot_number,
          entryTime: ticket.entry_time,
          exitTime,
          duration: fareDetails.durationFormatted,
          durationHours: fareDetails.durationHours,
          pricingBand: fareDetails.pricingBand,
          amountCharged: fareDetails.amount
        }
      };

    } catch (error) {
      if (inTransaction) {
        await client.query('ROLLBACK').catch(() => {});
      }
      console.error('Error in exitParking:', error);
      return { success: false, message: 'Internal server error' };
    } finally {
      client.release();
    }
  }

  /**
   /**
   * Get current slot availability
   */
  static async getAvailability() {
    try {
      const query = `
        SELECT vehicle_type, 
               COUNT(*) FILTER (WHERE is_occupied = FALSE) as available,
               COUNT(*) FILTER (WHERE is_occupied = TRUE) as occupied
        FROM slots
        GROUP BY vehicle_type
      `;

      const result = await pool.query(query);
      const availability = {
        BIKE: { available: 0, occupied: 0 },
        CAR: { available: 0, occupied: 0 },
        TRUCK: { available: 0, occupied: 0 }
      };

      result.rows.forEach(row => {
        if (availability[row.vehicle_type]) {
          availability[row.vehicle_type] = {
            available: parseInt(row.available, 10),
            occupied: parseInt(row.occupied, 10)
          };
        }
      });

      // Synchronize Redis cache with DB ground truth
      await RedisCache.initializeCache(availability).catch(() => {});
      return availability;
    } catch (error) {
      console.error('Error getting availability:', error);
      throw error;
    }
  }

  /**
   * Get slot details with occupancy status
   */
  static async getSlotDetails() {
    try {
      const query = `
        SELECT id, slot_number, vehicle_type, is_occupied
        FROM slots
        ORDER BY vehicle_type, slot_number
      `;

      const result = await pool.query(query);
      const slots = { BIKE: [], CAR: [], TRUCK: [] };

      result.rows.forEach(row => {
        if (slots[row.vehicle_type]) {
          slots[row.vehicle_type].push({
            id: row.id,
            slotNumber: row.slot_number,
            isOccupied: row.is_occupied
          });
        }
      });

      return slots;
    } catch (error) {
      console.error('Error getting slot details:', error);
      throw error;
    }
  }

  /**
   * Get ticket details
   */
  static async getTicket(ticketNumber) {
    try {
      const query = `
        SELECT t.*, s.slot_number
        FROM tickets t
        LEFT JOIN slots s ON t.slot_id = s.id
        WHERE t.ticket_number = $1
      `;
      const result = await pool.query(query, [ticketNumber]);
      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      console.error('Error getting ticket:', error);
      throw error;
    }
  }

  /**
   * Generate unique ticket number
   */
  static generateTicketNumber() {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TKT-${timestamp}-${random}`;
  }

  /**
   * Initialize Redis cache with current slot availability
   */
  static async initializeCache() {
    try {
      const availability = await this.getAvailability();
      for (const [vehicleType, data] of Object.entries(availability)) {
        await RedisCache.setInitialAvailable(vehicleType, data.available);
      }
      await RedisCache.initializeCache(availability);
      console.log('Cache initialized successfully');
    } catch (error) {
      console.error('Error initializing cache:', error);
    }
  }
}

module.exports = ParkingService;