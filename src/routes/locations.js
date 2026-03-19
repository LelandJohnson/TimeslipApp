const express = require('express');
const { body, validationResult } = require('express-validator');
const { getPool, sql } = require('../config/database');
const router = express.Router();

// GET all locations
router.get('/', async (req, res) => {
  try {
    const pool = getPool();
    const companyId = req.query.companyId;
    
    if (companyId) {
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .query(`
          SELECT l.*, c.CompanyName 
          FROM Locations l 
          JOIN Companies c ON l.CompanyID = c.CompanyID
          WHERE l.CompanyID = @companyId AND l.IsActive = 1
          ORDER BY l.LocationName
        `);
      return res.json(result.recordset);
    }
    
    const result = await pool.request()
      .query(`
        SELECT l.*, c.CompanyName 
        FROM Locations l 
        JOIN Companies c ON l.CompanyID = c.CompanyID
        WHERE l.IsActive = 1
        ORDER BY l.LocationName
      `);
    res.json(result.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch locations' });
  }
});

// GET single location
router.get('/:id', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.request()
      .input('locationId', sql.Int, req.params.id)
      .query(`
        SELECT l.*, c.CompanyName 
        FROM Locations l 
        JOIN Companies c ON l.CompanyID = c.CompanyID
        WHERE l.LocationID = @locationId
      `);
    
    if (result.recordset.length === 0) {
      return res.status(404).json({ error: 'Location not found' });
    }
    res.json(result.recordset[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch location' });
  }
});

// POST create location
router.post('/',
  body('companyId').isInt(),
  body('locationName').notEmpty().trim(),
  body('locationCode').notEmpty().trim(),
  body('locationType').notEmpty().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { companyId, locationName, locationCode, address, city, state, zipCode, locationType } = req.body;
      const pool = getPool();
      
      const result = await pool.request()
        .input('companyId', sql.Int, companyId)
        .input('locationName', sql.NVarChar(255), locationName)
        .input('locationCode', sql.NVarChar(50), locationCode)
        .input('address', sql.NVarChar(255), address || null)
        .input('city', sql.NVarChar(100), city || null)
        .input('state', sql.NVarChar(50), state || null)
        .input('zipCode', sql.NVarChar(20), zipCode || null)
        .input('locationType', sql.NVarChar(50), locationType)
        .query(`
          INSERT INTO Locations (CompanyID, LocationName, LocationCode, Address, City, State, ZipCode, LocationType)
          VALUES (@companyId, @locationName, @locationCode, @address, @city, @state, @zipCode, @locationType);
          SELECT SCOPE_IDENTITY() as LocationID;
        `);
      
      const locationId = result.recordset[0].LocationID;
      res.status(201).json({ 
        message: 'Location created successfully', 
        locationId
      });
    } catch (err) {
      console.error(err);
      if (err.message.includes('UNIQUE')) {
        return res.status(409).json({ error: 'Location code already exists for this company' });
      }
      res.status(500).json({ error: 'Failed to create location' });
    }
  }
);

// PUT update location
router.put('/:id',
  body('locationName').optional().notEmpty().trim(),
  body('locationType').optional().notEmpty().trim(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const { locationName, address, city, state, zipCode, locationType } = req.body;
      const pool = getPool();
      
      await pool.request()
        .input('locationId', sql.Int, req.params.id)
        .input('locationName', sql.NVarChar(255), locationName || null)
        .input('address', sql.NVarChar(255), address || null)
        .input('city', sql.NVarChar(100), city || null)
        .input('state', sql.NVarChar(50), state || null)
        .input('zipCode', sql.NVarChar(20), zipCode || null)
        .input('locationType', sql.NVarChar(50), locationType || null)
        .query(`
          UPDATE Locations 
          SET 
            LocationName = ISNULL(@locationName, LocationName),
            Address = ISNULL(@address, Address),
            City = ISNULL(@city, City),
            State = ISNULL(@state, State),
            ZipCode = ISNULL(@zipCode, ZipCode),
            LocationType = ISNULL(@locationType, LocationType),
            ModifiedDate = GETDATE()
          WHERE LocationID = @locationId
        `);
      
      res.json({ message: 'Location updated successfully' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to update location' });
    }
  }
);

// DELETE location (soft delete)
router.delete('/:id', async (req, res) => {
  try {
    const pool = getPool();
    await pool.request()
      .input('locationId', sql.Int, req.params.id)
      .query('UPDATE Locations SET IsActive = 0 WHERE LocationID = @locationId');
    
    res.json({ message: 'Location deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete location' });
  }
});

module.exports = router;
