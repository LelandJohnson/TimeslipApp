# Time Slip Management System - Workspace Instructions

## Project Overview
Node.js/Express web application for managing employee time slips across multiple companies. Built with Express.js and SQL Server, featuring comprehensive API endpoints for CRUD operations on companies, employees, locations, work classifications, and time slips.

## Technology Stack
- **Runtime**: Node.js 14+
- **Framework**: Express.js 4.18
- **Database**: SQL Server 2017+
- **Validation**: express-validator
- **Database Driver**: mssql

## Getting Started

### Prerequisites
- Node.js 14 or higher installed
- SQL Server 2017+ (or SQL Server Express)
- SQL Database with timeslipschema.sql applied

### Development Setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure database credentials
3. Ensure SQL Server database exists and schema is applied
4. Start development server: `npm run dev`
5. Server runs on http://localhost:3000

## Project Structure
- `src/server.js` - Main Express application
- `src/config/database.js` - SQL Server connection pool
- `src/routes/` - API route handlers
  - `companies.js` - Company management
  - `employees.js` - Employee management
  - `locations.js` - Location management
  - `workClassifications.js` - Work type definitions
  - `timeslips.js` - Time slip CRUD and approval workflow

## API Documentation
All endpoints accept/return JSON. Base URL: `http://localhost:3000/api`

### Key Endpoints
- **Companies**: `/companies` (GET all, POST create, PUT/:id update, DELETE/:id)
- **Employees**: `/employees` (GET all, POST create, PUT/:id update, DELETE/:id)
- **Locations**: `/locations` (GET all, POST create, PUT/:id update, DELETE/:id)
- **Classifications**: `/classifications` (GET all, POST create, PUT/:id update, DELETE/:id)
- **Timeslips**: `/timeslips` (GET all, POST create, PUT/:id update, DELETE/:id)
  - Special: `POST /:id/approve` and `POST /:id/reject`

See README.md for detailed API examples.

## Database Schema
Uses Time Slip Database schema with 12 tables:
- Core: Companies, Employees, Locations, WorkClassifications, TimeSlips
- Supporting: Departments, Projects, various assignment tables
- History: TimeSlipApprovals, PayRates

Database schema file: `timeslipschema.sql` (in parent repository)

## Key Features
- Multi-company support
- Time entry tracking with location and classification
- Approval workflow (Draft → Submitted → Approved/Rejected)
- Soft deletes for companies/employees/locations
- Input validation on all endpoints
- Error handling with meaningful responses

## Common Tasks

### Create a new managed entity
Add new route file in `src/routes/` following existing patterns (e.g., companies.js)

### Add database validation
Use `express-validator` body() checks in route definition

### Database queries
Use `pool.request()` with parameterized inputs to prevent SQL injection

### Change database connection
Update credentials in `.env` file (copied from `.env.example`)

## Testing
Start dev server and test endpoints with curl or Postman:
```bash
npm run dev
# In another terminal, test endpoints
```

## Troubleshooting

### Database connection fails
- Verify SQL Server is running
- Check credentials in `.env` file
- Ensure database exists and schema is applied
- Try setting `DB_TRUST_CERT=true` in .env

### Port already in use
- Change PORT in `.env` (default: 3000)
- Or kill process: `npx kill-port 3000`

### Validation errors on POST
- Ensure all required fields are provided
- Check email format, dates, numeric types
- Refer to route validation rules in each file

## Resources
- Express.js: https://expressjs.com/
- mssql package: https://github.com/tediousjs/node-mssql
- express-validator: https://express-validator.github.io/
