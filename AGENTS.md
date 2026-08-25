# Parking Lot Management System - Project Notes

## Quick Start Commands

### Docker (Recommended)
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild containers
docker-compose build --no-cache
docker-compose up -d
```

### Manual Development

#### Backend
```bash
cd backend
npm install
npm run dev
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Testing
```bash
cd backend
npm test
```

## Key Architecture Points

### Concurrency Safety
- PostgreSQL row-level locking with `FOR UPDATE SKIP LOCKED`
- Redis distributed locks using Redlock
- Atomic Redis operations for slot counters
- ACID transactions for slot allocation

### Database Strategy
- **PostgreSQL**: Transactional data (slots, tickets)
- **MongoDB**: Audit logs and analytics
- **Redis**: Caching and rate limiting

### API Rate Limiting
- Entry endpoint: 10 requests per minute
- Exit endpoint: 10 requests per minute
- General endpoints: 30 requests per minute

## Important Files

### Backend Core Services
- `backend/src/services/parkingService.js` - Main business logic with concurrency handling
- `backend/src/services/fareCalculator.js` - Pricing calculation logic
- `backend/src/services/redisCache.js` - Redis operations
- `backend/src/services/auditLogger.js` - MongoDB logging

### Configuration
- `backend/src/config/database.js` - Database connections
- `backend/src/config/redis.js` - Redis setup
- `backend/src/config/init.sql` - Database schema and seeding

### Frontend Components
- `frontend/src/App.jsx` - Main application with routing
- `frontend/src/components/SlotGrid.jsx` - Visual slot display
- `frontend/src/components/EntryForm.jsx` - Vehicle entry interface
- `frontend/src/components/ExitForm.jsx` - Vehicle exit interface
- `frontend/src/components/ActivityLog.jsx` - Real-time activity feed

## Troubleshooting

### Database Connection Issues
- Ensure Docker containers are running: `docker-compose ps`
- Check database logs: `docker-compose logs postgres` / `docker-compose logs mongodb` / `docker-compose logs redis`
- Verify environment variables in `.env` files

### Concurrency Test Failures
- Make sure Redis is running properly
- Check PostgreSQL connection health
- Verify that slots are being seeded correctly

### Frontend Connection Issues
- Verify backend is running on port 3001
- Check CORS configuration in backend
- Ensure VITE_API_URL is set correctly

## API Endpoints Summary

- `POST /api/parking/entry` - Vehicle entry
- `POST /api/parking/exit` - Vehicle exit  
- `GET /api/parking/availability` - Slot availability
- `GET /api/parking/slots` - Slot details
- `GET /api/parking/tickets/:ticketNumber` - Ticket details
- `GET /api/parking/audit-logs` - Activity logs
- `GET /api/parking/analytics` - Analytics data
- `GET /health` - Health check

## Slot Capacities
- Bike: 5 slots
- Car: 5 slots  
- Truck: 2 slots

## Pricing Model
- 0-3 hours: ₹30
- 3-6 hours: ₹85
- 6+ hours: ₹120
