const express = require('express');
const ParkingController = require('../controllers/parkingController');
const { entryRateLimiter, exitRateLimiter, generalRateLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Entry endpoint with rate limiting
router.post('/entry', entryRateLimiter, ParkingController.enter);

// Exit endpoint with rate limiting
router.post('/exit', exitRateLimiter, ParkingController.exit);

// Get availability
router.get('/availability', generalRateLimiter, ParkingController.getAvailability);

// Get slot details
router.get('/slots', generalRateLimiter, ParkingController.getSlotDetails);

// Get ticket details
router.get('/tickets/:ticketNumber', generalRateLimiter, ParkingController.getTicket);

// Get audit logs
router.get('/audit-logs', generalRateLimiter, ParkingController.getAuditLogs);

// Get analytics
router.get('/analytics', generalRateLimiter, ParkingController.getAnalytics);

module.exports = router;
