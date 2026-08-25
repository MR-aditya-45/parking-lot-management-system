const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  eventType: {
    type: String,
    enum: ['ENTRY_REQUESTED', 'SLOT_ALLOCATED', 'PARKING_FULL_REJECTED', 'EXIT_REQUESTED', 'PAYMENT_COMPLETED', 
           'ENTRY', 'EXIT', 'REJECTED_FULL', 'SLOT_FREED'], // Include legacy types for backward compatibility
    required: true
  },
  payload: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  responseTimeMs: {
    type: Number,
    default: 0
  },
  vehicleNumber: String,
  vehicleType: String,
  ticketId: String
}, {
  timestamps: true
});

// Index for faster queries
auditLogSchema.index({ eventType: 1, timestamp: -1 });
auditLogSchema.index({ timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
