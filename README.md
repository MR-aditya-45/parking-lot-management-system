# Parking Lot Management System

A production-ready, full-stack parking lot management system with real-time monitoring, concurrent request handling, and multi-database architecture.

## 🚀 Features

- **Real-time Slot Management**: Live monitoring of parking slot availability across vehicle types
- **Concurrent Request Handling**: Race condition prevention using PostgreSQL row-level locking and Redis distributed locks
- **Multi-Database Architecture**: PostgreSQL for transactional data, MongoDB for audit logs, Redis for caching
- **Tiered Pricing**: Automatic fare calculation based on parking duration
- **Modern Dashboard**: React-based UI with real-time updates and visual slot grid
- **Comprehensive Audit Trail**: Asynchronous logging of all parking events
- **Rate Limiting**: Redis-based rate limiting for API endpoints
- **Docker Support**: Complete containerization with docker-compose

## 📋 System Requirements

- Node.js 18+ 
- Docker & Docker Compose
- 4GB RAM minimum (for Docker containers)

## 🏗️ Architecture

### Technology Stack

**Backend:**
- Node.js + Express.js
- PostgreSQL (Primary Database)
- MongoDB + Mongoose (Audit Logs)
- Redis (Caching & Rate Limiting)
- Zod (Input Validation)
- ioredis + Redlock (Distributed Locking)

**Frontend:**
- React 18
- Vite (Build Tool)
- Tailwind CSS (Styling)
- Axios (HTTP Client)

**Infrastructure:**
- Docker & Docker Compose
- Nginx (Reverse Proxy)

### System Architecture Diagram

```
┌─────────────────┐
│   React UI      │
│   (Port 3000)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Nginx Proxy   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Express API    │
│   (Port 3001)   │
└────────┬────────┘
         │
    ┌────┴────┬─────────┬──────────┐
    ▼         ▼         ▼          ▼
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│PostgreSQL│ │ MongoDB│ │ Redis  │ │Redlock │
│Slots/   │ │Audit   │ │Cache/  │ │Distributed│
│Tickets  │ │Logs    │ │Rate    │ │Locks   │
└────────┘ └────────┘ └────────┘ └────────┘
```

### Concurrency Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    CONCURRENT ENTRY REQUEST                    │
└─────────────────────────────────────────────────────────────────┘

Request 1                    Request 2                    Request 3
    │                           │                           │
    ▼                           ▼                           ▼
┌─────────┐               ┌─────────┐               ┌─────────┐
│ Redis   │               │ Redis   │               │ Redis   │
│ Cache   │               │ Cache   │               │ Cache   │
│ Check   │               │ Check   │               │ Check   │
└────┬────┘               └────┬────┘               └────┬────┘
     │                          │                          │
     ▼                          ▼                          ▼
┌─────────┐               ┌─────────┐               ┌─────────┐
│Redlock  │               │Redlock  │               │Redlock  │
│Acquire  │               │Acquire  │               │Acquire  │
│Lock     │               │Lock     │               │Lock     │
└────┬────┘               └────┬────┘               └────┬────┘
     │                          │                          │
     ├─────────┬────────────────┴──────────────────────────┤
     │         │                                           │
     ▼         ▼                                           ▼
┌─────────┐ ┌─────────┐                               ┌─────────┐
│Lock     │ │Lock     │                               │Lock     │
│Granted  │ │Wait     │                               │Wait     │
└────┬────┘ └────┬────┘                               └────┬────┘
     │           │                                        │
     ▼           ▼                                        ▼
┌─────────┐ ┌─────────┐                           ┌─────────┐
│PostgreSQL│ │PostgreSQL│                           │PostgreSQL│
│SELECT   │ │SELECT   │                           │SELECT   │
│FOR UPDATE│ │FOR UPDATE│                           │FOR UPDATE│
│SKIP     │ │SKIP     │                           │SKIP     │
│LOCKED   │ │LOCKED   │                           │LOCKED   │
└────┬────┘ └────┬────┘                           └────┬────┘
     │           │                                        │
     ▼           ▼                                        ▼
┌─────────┐ ┌─────────┐                           ┌─────────┐
│Slot     │ │No Slot  │                           │No Slot  │
│Allocated│ │Available│                           │Available│
└────┬────┘ └────┬────┘                           └────┬────┘
     │           │                                        │
     ▼           ▼                                        ▼
┌─────────┐ ┌─────────┐                           ┌─────────┐
│Commit   │ │Rollback │                           │Rollback │
│Transaction│ │Transaction│                         │Transaction│
└────┬────┘ └────┬────┘                           └────┬────┘
     │           │                                        │
     ▼           ▼                                        ▼
┌─────────┐ ┌─────────┐                           ┌─────────┐
│Release  │ │Release  │                           │Release  │
│Lock     │ │Lock     │                           │Lock     │
└────┬────┘ └────┬────┘                           └────┬────┘
     │           │                                        │
     ▼           ▼                                        ▼
┌─────────┐ ┌─────────┐                           ┌─────────┐
│Ticket   │ │Parking  │                           │Parking  │
│Generated│ │Full     │                           │Full     │
│Response │ │Response │                           │Response │
└─────────┘ └─────────┘                           └─────────┘

RESULT: 1 Success, 2 "Parking Full" → No Race Condition! ✓
```

### Database Schema

**PostgreSQL Tables:**

**slots**
- `id` (SERIAL PRIMARY KEY)
- `slot_number` (VARCHAR UNIQUE)
- `vehicle_type` (ENUM: BIKE, CAR, TRUCK)
- `is_occupied` (BOOLEAN)
- `created_at`, `updated_at` (TIMESTAMP)

**tickets**
- `id` (SERIAL PRIMARY KEY)
- `ticket_number` (VARCHAR UNIQUE)
- `vehicle_number` (VARCHAR)
- `vehicle_type` (ENUM: BIKE, CAR, TRUCK)
- `slot_id` (FOREIGN KEY → slots.id)
- `entry_time`, `exit_time` (TIMESTAMP)
- `amount_charged` (DECIMAL)
- `status` (ENUM: ACTIVE, CLOSED)
- `created_at`, `updated_at` (TIMESTAMP)

**MongoDB Collections:**

**AuditLog**
- `eventType` (ENUM: ENTRY, EXIT, REJECTED_FULL, SLOT_ALLOCATED, SLOT_FREED)
- `payload` (Mixed)
- `timestamp` (Date)
- `responseTimeMs` (Number)
- `vehicleNumber`, `vehicleType`, `ticketId` (String)

### Pricing Model

| Duration | Fare |
|----------|------|
| Up to 3 hours | ₹30 |
| >3 to 6 hours | ₹85 |
| >6 hours | ₹120 |

### Slot Capacity

| Vehicle Type | Total Slots |
|--------------|--------------|
| Bike | 5 |
| Car | 5 |
| Truck | 2 |

## 🚀 Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
```bash
git clone <repository-url>
cd Parking_Lot
```

2. **Start all services**
```bash
docker-compose up -d
```

3. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API Health: http://localhost:3001/health

4. **View logs**
```bash
docker-compose logs -f
```

5. **Stop services**
```bash
docker-compose down
```

### Manual Setup (Development)

#### Backend Setup

1. **Install dependencies**
```bash
cd backend
npm install
```

2. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. **Start PostgreSQL, MongoDB, and Redis**
```bash
# Using Docker for databases
docker run -d -p 5432:5432 -e POSTGRES_DB=parking_lot -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres postgres:15-alpine
docker run -d -p 27017:27017 mongo:7.0
docker run -d -p 6379:6379 redis:7-alpine
```

4. **Start the backend server**
```bash
npm run dev
```

#### Frontend Setup

1. **Install dependencies**
```bash
cd frontend
npm install
```

2. **Start the development server**
```bash
npm run dev
```

3. **Access the application**
- Frontend: http://localhost:3000

## 🧪 Testing

### Concurrency Test

The system includes a comprehensive concurrency test to verify race condition prevention:

```bash
cd backend
npm test
```

This test:
1. Fills all slots except one for a specific vehicle type
2. Sends 10 simultaneous requests for the last remaining slot
3. Verifies that only 1 succeeds and 9 receive "Parking Full"

**Expected Output:**
```
✓ TEST PASSED: Race condition prevented successfully!
  - Exactly 1 request succeeded
  - All other requests received "Parking Full"
```

### API Testing

You can test the API endpoints using curl or Postman:

**Entry:**
```bash
curl -X POST http://localhost:3001/api/parking/entry \
  -H "Content-Type: application/json" \
  -d '{"vehicleNumber":"MH-01-AB-1234","vehicleType":"CAR"}'
```

**Exit:**
```bash
curl -X POST http://localhost:3001/api/parking/exit \
  -H "Content-Type: application/json" \
  -d '{"identifier":"TKT-ABC123-XYZ456","identifierType":"ticketId"}'
```

**Availability:**
```bash
curl http://localhost:3001/api/parking/availability
```

## 📡 API Endpoints

### Entry & Exit
- `POST /api/parking/entry` - Vehicle entry and ticket generation
- `POST /api/parking/exit` - Vehicle exit and fare calculation

### Monitoring
- `GET /api/parking/availability` - Get current slot availability
- `GET /api/parking/slots` - Get detailed slot information
- `GET /api/parking/tickets/:ticketNumber` - Get ticket details

### Analytics
- `GET /api/parking/audit-logs` - Get recent activity logs
- `GET /api/parking/analytics` - Get analytics data

### System
- `GET /health` - Health check endpoint
- `GET /` - API information

## 🔧 Configuration

### Environment Variables

**Backend (.env):**
```env
PORT=3001
NODE_ENV=development

# PostgreSQL
POSTGRES_HOST=postgres
POSTGRES_PORT=5432
POSTGRES_DB=parking_lot
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# MongoDB
MONGODB_URI=mongodb://mongodb:27017/parking_lot_audit

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
```

**Frontend (.env):**
```env
VITE_API_URL=http://localhost:3001
```

## 📁 Project Structure

```
Parking_Lot/
├── backend/
│   ├── src/
│   │   ├── config/          # Database and Redis configuration
│   │   ├── controllers/     # Request handlers
│   │   ├── middleware/      # Express middleware
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── utils/           # Utility functions
│   │   └── server.js        # Application entry point
│   ├── tests/               # Test scripts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── services/        # API services
│   │   ├── App.jsx          # Main application
│   │   └── main.jsx         # React entry point
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## 🔒 Security Features

- **Input Validation**: Zod schema validation for all API inputs
- **SQL Injection Prevention**: Parameterized queries
- **Rate Limiting**: Redis-based rate limiting on entry/exit endpoints
- **CORS**: Configured CORS policies
- **Environment Variables**: Sensitive data stored in environment variables

## 🚨 Error Handling

The system implements comprehensive error handling:

- **Validation Errors**: 400 with detailed error messages
- **Not Found**: 404 for missing resources
- **Conflict**: 409 for parking full scenarios
- **Server Errors**: 500 with generic error messages
- **Graceful Degradation**: Cache failures don't break core functionality

## 📊 Monitoring & Logging

- **MongoDB Audit Logs**: All parking events logged asynchronously
- **Console Logging**: Detailed server-side logging
- **Response Time Tracking**: Performance monitoring
- **Activity Feed**: Real-time activity log in the UI

## 🔄 Database Migrations

The system uses SQL initialization scripts that run on startup:

- **Schema Creation**: Tables, indexes, and triggers
- **Data Seeding**: Initial slot allocation (5 bikes, 5 cars, 2 trucks)
- **Automatic Updates**: Timestamp triggers for updated_at columns

## 🐛 Troubleshooting

### Common Issues

**Backend won't start:**
- Check if databases are running: `docker-compose ps`
- Verify database connections in .env file
- Check logs: `docker-compose logs backend`

**Frontend can't connect to backend:**
- Verify backend is running on port 3001
- Check CORS configuration
- Ensure API_URL is correct in frontend .env

**Concurrency test fails:**
- Ensure Redis is running properly
- Check PostgreSQL connection
- Verify Redlock configuration

### Docker Issues

**Container won't start:**
```bash
docker-compose down -v
docker-compose up -d
```

**View container logs:**
```bash
docker-compose logs -f [service-name]
```

**Rebuild containers:**
```bash
docker-compose build --no-cache
docker-compose up -d
```

## 🚀 Deployment

### Production Considerations

1. **Environment Variables**: Use secure secret management
2. **Database Backups**: Implement PostgreSQL and MongoDB backup strategies
3. **SSL/TLS**: Enable HTTPS for production
4. **Load Balancing**: Consider horizontal scaling for high traffic
5. **Monitoring**: Implement application monitoring (e.g., Prometheus, Grafana)
6. **Logging**: Centralized logging solution (e.g., ELK stack)

### Docker Production

```bash
docker-compose -f docker-compose.yml up -d
```

## 📝 License

ISC

## 👥 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests
5. Submit a pull request

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review API documentation
- Check system logs

## 🎯 Future Enhancements

- [ ] User authentication and authorization
- [ ] Payment gateway integration
- [ ] Mobile application
- [ ] Advanced analytics dashboard
- [ ] SMS/email notifications
- [ ] Multi-location support
- [ ] Seasonal pricing
- [ ] VIP slot management
- [ ] License plate recognition integration
- [ ] IoT sensor integration

---

**Built with ❤️ using Node.js, React, PostgreSQL, MongoDB, and Redis**
