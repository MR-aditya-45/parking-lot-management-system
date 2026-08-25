const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { pool, connectMongoDB, testPostgresConnection } = require('./config/database');
const { initializeDatabase } = require('./config/initDatabase');
const ParkingService = require('./services/parkingService');
const parkingRoutes = require('./routes/parkingRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/parking', parkingRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString() 
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({ 
    message: 'Parking Lot Management System API',
    version: '1.0.0',
    endpoints: {
      entry: 'POST /api/parking/entry',
      exit: 'POST /api/parking/exit',
      availability: 'GET /api/parking/availability',
      slots: 'GET /api/parking/slots',
      ticket: 'GET /api/parking/tickets/:ticketNumber',
      auditLogs: 'GET /api/parking/audit-logs',
      analytics: 'GET /api/parking/analytics'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error' 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Endpoint not found' 
  });
});

// Initialize application
const initializeApp = async () => {
  try {
    console.log('Starting Parking Lot Management System...');
    
    // Test database connections
    await testPostgresConnection();
    await connectMongoDB();
    
    // Initialize database schema and seed data
    await initializeDatabase();
    
    // Initialize Redis cache
    await ParkingService.initializeCache();
    
    // Start server
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log('API endpoints available at http://localhost:' + PORT + '/api/parking');
    });
    
  } catch (error) {
    console.error('Failed to initialize application:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  await pool.end();
  process.exit(0);
});

// Start the application
initializeApp();

module.exports = app;
