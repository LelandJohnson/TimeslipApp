const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const router = express.Router();

// GET all companies
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .query('SELECT * FROM Companies WHERE IsActive = 1 ORDER BY CompanyName');
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// GET single company
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('companyId', sql.Int, req.params.id)
      .query('SELECT * FROM Companies WHERE CompanyID = @companyId');
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch company' });
  }
});

// POST create company
router.post('/',
  body('companyName').notEmpty().trim(),
  body('companyCode').notEmpty().trim(),
  body('email').optional().isEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { companyName, companyCode, address, city, state, zipCode, phone, email } = req.body;
      const pool = getPool();
      
      const result = await pool.request()
        .input('companyName', sql.NVarChar(255), companyName)
        .input('companyCode', sql.NVarChar(50), companyCode)
        .input('address', sql.NVarChar(255), address || null)
        .input('city', sql.NVarChar(100), city || null)
        .input('state', sql.NVarChar(50), state || null)
        .input('zipCode', sql.NVarChar(20), zipCode || null)
        .input('phone', sql.NVarChar(20), phone || null)
        .input('email', sql.NVarChar(255), email || null)
        .query(`
          INSERT INTO Companies (CompanyName, CompanyCode, Address, City, State, ZipCode, Phone, Email)
          VALUES (@companyName, @companyCode, @address, @city, @state, @zipCode, @phone, @email);
          SELECT SCOPE_IDENTITY() as CompanyID;
        `);
      
      const companyId = result.recordset[0].CompanyID;
      res.status(201).json({ 
        message: 'Company created successfully', 
        companyId
      });
    } catch (err) {
      console.error(err);
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'Company code or name already exists' });
      }
      res.status(500).json({ error: 'Failed to create company' });
    }
  }
);

// PUT update company
router.put('/:id',
  body('companyName').optional().notEmpty().trim(),
  body('email').optional().isEmail(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { companyName, address, city, state, zipCode, phone, email } = req.body;
      const pool = getPool();
      
      await pool.request()
        .input('companyId', sql.Int, req.params.id)
        .input('companyName', sql.NVarChar(255), companyName || null)
        .input('address', sql.NVarChar(255), address || null)
        .input('city', sql.NVarChar(100), city || null)
        .input('state', sql.NVarChar(50), state || null)
        .input('zipCode', sql.NVarChar(20), zipCode || null)
        .input('phone', sql.NVarChar(20), phone || null)
        .input('email', sql.NVarChar(255), email || null)
        .query(`
          UPDATE Companies 
          SET 
            CompanyName = ISNULL(@companyName, CompanyName),
            Address = ISNULL(@address, Address),
            City = ISNULL(@city, City),
            State = ISNULL(@state, State),
            ZipCode = ISNULL(@zipCode, ZipCode),
            Phone = ISNULL(@phone, Phone),
            Email = ISNULL(@email, Email),
            ModifiedDate = GETDATE()
          WHERE CompanyID = @companyId
        `);
      
      res.json({ message: 'Company updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update company' });
    }
  }
);

// DELETE company (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('companyId', sql.Int, req.params.id)
      .query('UPDATE Companies SET IsActive = 0 WHERE CompanyID = @companyId');
    
    res.json({ message: 'Company deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

module.exports = router;
