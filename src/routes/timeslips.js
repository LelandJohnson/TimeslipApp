const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const router = express.Router();

// GET all timeslips
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const employeeId = req.query.employeeId;
    const companyId = req.query.companyId;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;
    const status = req.query.status;
    
    let query = `
      SELECT ts.*, e.FirstName, e.LastName, c.CompanyName, l.LocationName, 
             wc.ClassificationName, wc.BillableFlag
      FROM TimeSlips ts
      JOIN Employees e ON ts.EmployeeID = e.EmployeeID
      JOIN Companies c ON ts.CompanyID = c.CompanyID
      JOIN Locations l ON ts.LocationID = l.LocationID
      JOIN WorkClassifications wc ON ts.ClassificationID = wc.ClassificationID
      WHERE 1=1
    `;
    
    const request = pool.request();
    
    if (employeeId) {
      query += ' AND ts.EmployeeID = @employeeId';
      request.input('employeeId', sql.Int, employeeId);
    }
    if (companyId) {
      query += ' AND ts.CompanyID = @companyId';
      request.input('companyId', sql.Int, companyId);
    }
    if (startDate) {
      query += ' AND ts.SlipDate >= @startDate';
      request.input('startDate', sql.Date, startDate);
    }
    if (endDate) {
      query += ' AND ts.SlipDate <= @endDate';
      request.input('endDate', sql.Date, endDate);
    }
    if (status) {
      query += ' AND ts.Status = @status';
      request.input('status', sql.NVarChar(50), status);
    }
    
    query += ' ORDER BY ts.SlipDate DESC, ts.TimeSlipID DESC';
    
    const result = await request.query(query);
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch timeslips' });
  }
});

// GET single timeslip
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('timeSlipId', sql.Int, req.params.id)
      .query(`
        SELECT ts.*, e.FirstName, e.LastName, c.CompanyName, l.LocationName, 
               wc.ClassificationName, wc.BillableFlag
        FROM TimeSlips ts
        JOIN Employees e ON ts.EmployeeID = e.EmployeeID
        JOIN Companies c ON ts.CompanyID = c.CompanyID
        JOIN Locations l ON ts.LocationID = l.LocationID
        JOIN WorkClassifications wc ON ts.ClassificationID = wc.ClassificationID
        WHERE ts.TimeSlipID = @timeSlipId
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Time slip not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch time slip' });
  }
});

// POST create timeslip
router.post('/',
  body('employeeId').isInt(),
  body('companyId').isInt(),
  body('locationId').isInt(),
  body('classificationId').isInt(),
  body('slipDate').isISO8601(),
  body('startTime').matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('endTime').matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('hoursWorked').isFloat({ min: 0.01 }),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { 
        employeeId, companyId, locationId, classificationId, 
        slipDate, startTime, endTime, hoursWorked, description, 
        billableYN, createdBy 
      } = req.body;
      const pool = getPool();
      
      const result = await pool.request()
        .input('employeeId', sql.Int, employeeId)
        .input('companyId', sql.Int, companyId)
        .input('locationId', sql.Int, locationId)
        .input('classificationId', sql.Int, classificationId)
        .input('slipDate', sql.Date, slipDate)
        .input('startTime', sql.Time, startTime)
        .input('endTime', sql.Time, endTime)
        .input('hoursWorked', sql.Decimal(5, 2), hoursWorked)
        .input('description', sql.NVarChar(1000), description || null)
        .input('billableYN', sql.Bit, billableYN ? 1 : 1)
        .input('createdBy', sql.NVarChar(255), createdBy || 'System')
        .input('modifiedBy', sql.NVarChar(255), createdBy || 'System')
        .query(`
          INSERT INTO TimeSlips 
            (EmployeeID, CompanyID, LocationID, ClassificationID, SlipDate, 
             StartTime, EndTime, HoursWorked, Description, BillableYN, 
             Status, CreatedBy, ModifiedBy)
          VALUES 
            (@employeeId, @companyId, @locationId, @classificationId, @slipDate, 
             @startTime, @endTime, @hoursWorked, @description, @billableYN, 
             'Draft', @createdBy, @modifiedBy);
          SELECT SCOPE_IDENTITY() as TimeSlipID;
        `);
      
      const timeSlipId = result.recordset[0].TimeSlipID;
      res.status(201).json({ 
        message: 'Time slip created successfully', 
        timeSlipId
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create time slip: ' + err.message });
    }
  }
);

// PUT update timeslip
router.put('/:id',
  body('startTime').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('endTime').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/),
  body('hoursWorked').optional().isFloat({ min: 0.01 }),
  body('status').optional().isIn(['Draft', 'Submitted', 'Approved', 'Rejected']),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { startTime, endTime, hoursWorked, description, billableYN, status, notes, modifiedBy } = req.body;
      const pool = getPool();
      
      await pool.request()
        .input('timeSlipId', sql.Int, req.params.id)
        .input('startTime', sql.Time, startTime || null)
        .input('endTime', sql.Time, endTime || null)
        .input('hoursWorked', sql.Decimal(5, 2), hoursWorked || null)
        .input('description', sql.NVarChar(1000), description || null)
        .input('billableYN', sql.Bit, billableYN !== undefined ? (billableYN ? 1 : 0) : null)
        .input('status', sql.NVarChar(50), status || null)
        .input('notes', sql.NVarChar(1000), notes || null)
        .input('modifiedBy', sql.NVarChar(255), modifiedBy || 'System')
        .query(`
          UPDATE TimeSlips 
          SET 
            StartTime = ISNULL(@startTime, StartTime),
            EndTime = ISNULL(@endTime, EndTime),
            HoursWorked = ISNULL(@hoursWorked, HoursWorked),
            Description = ISNULL(@description, Description),
            BillableYN = ISNULL(@billableYN, BillableYN),
            Status = ISNULL(@status, Status),
            Notes = ISNULL(@notes, Notes),
            ModifiedBy = @modifiedBy,
            ModifiedDate = GETDATE()
          WHERE TimeSlipID = @timeSlipId
        `);
      
      res.json({ message: 'Time slip updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update time slip' });
    }
  }
);

// DELETE timeslip
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('timeSlipId', sql.Int, req.params.id)
      .query('DELETE FROM TimeSlips WHERE TimeSlipID = @timeSlipId');
    
    res.json({ message: 'Time slip deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete time slip' });
  }
});

// POST approve timeslip
router.post('/:id/approve',
  body('approvedBy').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { approvedBy, comments } = req.body;
      const pool = getPool();
      
      // Update timeslip status
      await pool.request()
        .input('timeSlipId', sql.Int, req.params.id)
        .query(`
          UPDATE TimeSlips 
          SET Status = 'Approved', ModifiedDate = GETDATE()
          WHERE TimeSlipID = @timeSlipId
        `);
      
      // Log approval
      await pool.request()
        .input('timeSlipId', sql.Int, req.params.id)
        .input('approvedBy', sql.NVarChar(255), approvedBy)
        .input('comments', sql.NVarChar(1000), comments || null)
        .query(`
          INSERT INTO TimeSlipApprovals (TimeSlipID, ApprovedBy, ApprovalStatus, Comments)
          VALUES (@timeSlipId, @approvedBy, 'Approved', @comments)
        `);
      
      res.json({ message: 'Time slip approved successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to approve time slip' });
    }
  }
);

// POST reject timeslip
router.post('/:id/reject',
  body('approvedBy').notEmpty(),
  body('comments').notEmpty(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { approvedBy, comments } = req.body;
      const pool = getPool();
      
      // Update timeslip status
      await pool.request()
        .input('timeSlipId', sql.Int, req.params.id)
        .query(`
          UPDATE TimeSlips 
          SET Status = 'Rejected', ModifiedDate = GETDATE()
          WHERE TimeSlipID = @timeSlipId
        `);
      
      // Log rejection
      await pool.request()
        .input('timeSlipId', sql.Int, req.params.id)
        .input('approvedBy', sql.NVarChar(255), approvedBy)
        .input('comments', sql.NVarChar(1000), comments)
        .query(`
          INSERT INTO TimeSlipApprovals (TimeSlipID, ApprovedBy, ApprovalStatus, Comments)
          VALUES (@timeSlipId, @approvedBy, 'Rejected', @comments)
        `);
      
      res.json({ message: 'Time slip rejected successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to reject time slip' });
    }
  }
);

module.exports = router;
