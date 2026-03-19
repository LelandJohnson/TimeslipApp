# Time Slip Management System

A comprehensive Node.js/Express web application for managing employee time slips across multiple companies with support for locations, work classifications, and approval workflows.

## Features

- **Multi-Company Support**: Manage time slips for multiple companies
- **Employee Management**: Create and manage employees across companies
- **Location Tracking**: Track work by physical or virtual location
- **Work Classification**: Categorize work by type (billable/non-billable)
- **Time Slip Management**: Create, edit, and track time entries
- **Approval Workflow**: Submit, approve, or reject time slips
- **Comprehensive API**: RESTful API for all operations
- **Validation**: Input validation on all endpoints
- **Error Handling**: Robust error handling and logging

## Prerequisites

- Node.js 14+ 
- SQL Server 2017+ (or SQL Server Express)
- npm or yarn

## Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd timeslip-management-system
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

4. **Create database**
Run the SQL schema from the `timeslipschema.sql` file on your SQL Server instance

5. **Start the server**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### Companies
- `GET /api/companies` - List all companies
- `GET /api/companies/:id` - Get company details
- `POST /api/companies` - Create new company
- `PUT /api/companies/:id` - Update company
- `DELETE /api/companies/:id` - Delete company

### Employees
- `GET /api/employees` - List all employees (optional: ?companyId=X)
- `GET /api/employees/:id` - Get employee details
- `POST /api/employees` - Create new employee
- `PUT /api/employees/:id` - Update employee
- `DELETE /api/employees/:id` - Delete employee

### Locations
- `GET /api/locations` - List all locations (optional: ?companyId=X)
- `GET /api/locations/:id` - Get location details
- `POST /api/locations` - Create new location
- `PUT /api/locations/:id` - Update location
- `DELETE /api/locations/:id` - Delete location

### Work Classifications
- `GET /api/classifications` - List all classifications (optional: ?companyId=X)
- `GET /api/classifications/:id` - Get classification details
- `POST /api/classifications` - Create new classification
- `PUT /api/classifications/:id` - Update classification
- `DELETE /api/classifications/:id` - Delete classification

### Time Slips
- `GET /api/timeslips` - List all time slips (optional filters: ?employeeId=X&companyId=X&startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&status=Draft)
- `GET /api/timeslips/:id` - Get time slip details
- `POST /api/timeslips` - Create new time slip
- `PUT /api/timeslips/:id` - Update time slip
- `DELETE /api/timeslips/:id` - Delete time slip
- `POST /api/timeslips/:id/approve` - Approve time slip
- `POST /api/timeslips/:id/reject` - Reject time slip

## API Request Examples

### Create a Company
```bash
curl -X POST http://localhost:3000/api/companies \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Acme Corp",
    "companyCode": "ACME",
    "address": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zipCode": "62701",
    "email": "info@acmecorp.com"
  }'
```

### Create an Employee
```bash
curl -X POST http://localhost:3000/api/employees \
  -H "Content-Type: application/json" \
  -d '{
    "companyId": 1,
    "firstName": "John",
    "lastName": "Doe",
    "employeeCode": "EMP001",
    "hireDate": "2024-01-15",
    "email": "john.doe@acmecorp.com"
  }'
```

### Create a Time Slip
```bash
curl -X POST http://localhost:3000/api/timeslips \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": 1,
    "companyId": 1,
    "locationId": 1,
    "classificationId": 1,
    "slipDate": "2024-03-19",
    "startTime": "09:00:00",
    "endTime": "17:00:00",
    "hoursWorked": 8,
    "description": "Regular work day",
    "createdBy": "john.doe@acmecorp.com"
  }'
```

## Database Schema

The application uses the Time Slip Database schema with the following tables:
- Companies
- Employees
- Locations
- WorkClassifications
- TimeSlips
- TimeSlipApprovals
- Departments
- Projects
- EmployeeDepartmentAssignments
- EmployeeProjectAssignments
- PayRates
- TimeSlipProjects

See `timeslipschema.sql` for complete schema definition.

## Project Structure

```
src/
  ├── server.js              # Express app setup
  ├── config/
  │   └── database.js        # Database configuration
  └── routes/
      ├── companies.js       # Company endpoints
      ├── employees.js       # Employee endpoints
      ├── locations.js       # Location endpoints
      ├── workClassifications.js  # Classification endpoints
      └── timeslips.js       # Time slip endpoints
```

## Error Handling

All endpoints return appropriate HTTP status codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `404` - Not Found
- `409` - Conflict (duplicate records)
- `500` - Server Error

## Development

Use `npm run dev` for development mode which includes:
- Auto-reload on file changes (via nodemon)
- Detailed error logging
- Console output for debugging

## Testing

Run tests with:
```bash
npm test
```

## License

MIT

## Support

For issues or questions, please refer to the project documentation or contact the development team.
