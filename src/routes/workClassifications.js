const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const router = express.Router();

// GET all classifications
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const companyId = req.query.companyId;
    
    if (companyId) {
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .query(`
          SELECT wc.*, c.CompanyName 
          FROM WorkClassifications wc 
          JOIN Companies c ON wc.CompanyID = c.CompanyID
          WHERE wc.CompanyID = @companyId AND wc.IsActive = 1
          ORDER BY wc.ClassificationName
        `);
      return res.json(result.recordset);
    }
    
    const result = await pool.request()
      .query(`
        SELECT wc.*, c.CompanyName 
        FROM WorkClassifications wc 
        JOIN Companies c ON wc.CompanyID = c.CompanyID
        WHERE wc.IsActive = 1
        ORDER BY wc.ClassificationName
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch classifications' });
  }
});

// GET single classification
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('classificationId', sql.Int, req.params.id)
      .query(`
        SELECT wc.*, c.CompanyName 
        FROM WorkClassifications wc 
        JOIN Companies c ON wc.CompanyID = c.CompanyID
        WHERE wc.ClassificationID = @classificationId
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Classification not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch classification' });
  }
});

// POST create classification
router.post('/',
  body('companyId').isInt(),
  body('classificationName').notEmpty().trim(),
  body('classificationCode').notEmpty().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { companyId, classificationName, classificationCode, description, billableFlag } = req.body;
      const pool = getPool();
      
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .input('classificationName', sql.NVarChar(255), classificationName)
        .input('classificationCode', sql.NVarChar(50), classificationCode)
        .input('description', sql.NVarChar(500), description || null)
        .input('billableFlag', sql.Bit, billableFlag ? 1 : 0)
        .query(`
          INSERT INTO WorkClassifications (CompanyID, ClassificationName, ClassificationCode, Description, BillableFlag)
          VALUES (@companyId, @classificationName, @classificationCode, @description, @billableFlag);
          SELECT SCOPE_IDENTITY() as ClassificationID;
        `);
      
      const classificationId = result.recordset[0].ClassificationID;
      res.status(201).json({ 
        message: 'Classification created successfully', 
        classificationId
      });
    } catch (err) {
      console.error(err);
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'Classification code already exists for this company' });
      }
      res.status(500).json({ error: 'Failed to create classification' });
    }
  }
);

// PUT update classification
router.put('/:id',
  body('classificationName').optional().notEmpty().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { classificationName, description, billableFlag } = req.body;
      const pool = getPool();
      
      await pool.request()
        .input('classificationId', sql.Int, req.params.id)
        .input('classificationName', sql.NVarChar(255), classificationName || null)
        .input('description', sql.NVarChar(500), description || null)
        .input('billableFlag', sql.Bit, billableFlag !== undefined ? (billableFlag ? 1 : 0) : null)
        .query(`
          UPDATE WorkClassifications 
          SET 
            ClassificationName = ISNULL(@classificationName, ClassificationName),
            Description = ISNULL(@description, Description),
            BillableFlag = ISNULL(@billableFlag, BillableFlag),
            ModifiedDate = GETDATE()
          WHERE ClassificationID = @classificationId
        `);
      
      res.json({ message: 'Classification updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update classification' });
    }
  }
);

// DELETE classification (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('classificationId', sql.Int, req.params.id)
      .query('UPDATE WorkClassifications SET IsActive = 0 WHERE ClassificationID = @classificationId');
    
    res.json({ message: 'Classification deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete classification' });
  }
});

module.exports = router;
