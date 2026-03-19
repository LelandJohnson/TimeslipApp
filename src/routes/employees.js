const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const router = express.Router();

// GET all employees
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const companyId = req.query.companyId;
    
    if (companyId) {
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .query(`
          SELECT e.*, c.CompanyName 
          FROM Employees e 
          JOIN Companies c ON e.CompanyID = c.CompanyID
          WHERE e.CompanyID = @companyId AND e.IsActive = 1
          ORDER BY e.LastName, e.FirstName
        `);
      return res.json(result.recordset);
    }
    
    const result = await pool.request()
      .query(`
        SELECT e.*, c.CompanyName 
        FROM Employees e 
        JOIN Companies c ON e.CompanyID = c.CompanyID
        WHERE e.IsActive = 1
        ORDER BY e.LastName, e.FirstName
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch employees' });
  }
});

// GET single employee
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('employeeId', sql.Int, req.params.id)
      .query(`
        SELECT e.*, c.CompanyName 
        FROM Employees e 
        JOIN Companies c ON e.CompanyID = c.CompanyID
        WHERE e.EmployeeID = @employeeId
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Employee not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch employee' });
  }
});

// POST create employee
router.post('/',
  body('companyId').isInt(),
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('employeeCode').notEmpty().trim(),
  body('hireDate').isISO8601(),
  body('email').optional().isEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { companyId, firstName, lastName, email, phone, employeeCode, hireDate } = req.body;
      const pool = getPool();
      
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .input('firstName', sql.NVarChar(100), firstName)
        .input('lastName', sql.NVarChar(100), lastName)
        .input('email', sql.NVarChar(255), email || null)
        .input('phone', sql.NVarChar(20), phone || null)
        .input('employeeCode', sql.NVarChar(50), employeeCode)
        .input('hireDate', sql.Date, hireDate)
        .query(`
          INSERT INTO Employees (CompanyID, FirstName, LastName, Email, Phone, EmployeeCode, HireDate)
          VALUES (@companyId, @firstName, @lastName, @email, @phone, @employeeCode, @hireDate);
          SELECT SCOPE_IDENTITY() as EmployeeID;
        `);
      
      const employeeId = result.recordset[0].EmployeeID;
      res.status(201).json({ 
        message: 'Employee created successfully', 
        employeeId
      });
    } catch (err) {
      console.error(err);
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'Employee code already exists for this company' });
      }
      res.status(500).json({ error: 'Failed to create employee' });
    }
  }
);

// PUT update employee
router.put('/:id',
  body('firstName').optional().notEmpty().trim(),
  body('lastName').optional().notEmpty().trim(),
  body('email').optional().isEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { firstName, lastName, email, phone } = req.body;
      const pool = getPool();
      
      await pool.request()
        .input('employeeId', sql.Int, req.params.id)
        .input('firstName', sql.NVarChar(100), firstName || null)
        .input('lastName', sql.NVarChar(100), lastName || null)
        .input('email', sql.NVarChar(255), email || null)
        .input('phone', sql.NVarChar(20), phone || null)
        .query(`
          UPDATE Employees 
          SET 
            FirstName = ISNULL(@firstName, FirstName),
            LastName = ISNULL(@lastName, LastName),
            Email = ISNULL(@email, Email),
            Phone = ISNULL(@phone, Phone),
            ModifiedDate = GETDATE()
          WHERE EmployeeID = @employeeId
        `);
      
      res.json({ message: 'Employee updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update employee' });
    }
  }
);

// DELETE employee (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('employeeId', sql.Int, req.params.id)
      .query('UPDATE Employees SET IsActive = 0 WHERE EmployeeID = @employeeId');
    
    res.json({ message: 'Employee deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete employee' });
  }
});

module.exports = router;
