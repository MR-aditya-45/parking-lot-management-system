const { z } = require('zod');

// Entry validation schema
const entrySchema = z.object({
  vehicleNumber: z.string()
    .min(1, 'Vehicle number is required')
    .max(20, 'Vehicle number must be less than 20 characters')
    .regex(/^[A-Z0-9-]+$/, 'Vehicle number must contain only uppercase letters, numbers, and hyphens'),
  vehicleType: z.enum(['BIKE', 'CAR', 'TRUCK'], {
    errorMap: () => ({ message: 'Vehicle type must be BIKE, CAR, or TRUCK' })
  })
});

// Exit validation schema (by ticket ID)
const exitByTicketSchema = z.object({
  ticketId: z.string()
    .min(1, 'Ticket ID is required')
    .max(50, 'Ticket ID must be less than 50 characters')
});

// Exit validation schema (by vehicle number)
const exitByVehicleSchema = z.object({
  vehicleNumber: z.string()
    .min(1, 'Vehicle number is required')
    .max(20, 'Vehicle number must be less than 20 characters')
    .regex(/^[A-Z0-9-]+$/, 'Vehicle number must contain only uppercase letters, numbers, and hyphens')
});

// Generic exit schema (accepts either ticketId or vehicleNumber)
const exitSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  identifierType: z.enum(['ticketId', 'vehicleNumber']).default('ticketId')
});

// Ticket query schema
const ticketQuerySchema = z.object({
  ticketNumber: z.string()
    .min(1, 'Ticket number is required')
    .max(50, 'Ticket number must be less than 50 characters')
});

module.exports = {
  entrySchema,
  exitByTicketSchema,
  exitByVehicleSchema,
  exitSchema,
  ticketQuerySchema
};
