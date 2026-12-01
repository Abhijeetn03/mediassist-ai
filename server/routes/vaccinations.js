/**
 * Vaccination Records Routes — /api/vaccinations
 * GET    /api/vaccinations           — My vaccination records
 * GET    /api/vaccinations/:id       — Single record
 * POST   /api/vaccinations           — Add record
 * PUT    /api/vaccinations/:id       — Update record
 * DELETE /api/vaccinations/:id       — Delete record
 */
import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../db.js';
import { authenticate } from './auth.js';

const router = express.Router();

// ─── GET /api/vaccinations ────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    let rows;
    if (req.user.role === 'admin') {
      [rows] = await pool.query(`
        SELECT v.*, u.name AS patient_name FROM vaccination_records v
        JOIN users u ON u.id = v.patient_id
        ORDER BY v.date_given DESC
      `);
    } else {
      [rows] = await pool.query(
        'SELECT * FROM vaccination_records WHERE patient_id = ? ORDER BY date_given DESC',
        [req.user.id]
      );
    }
    res.json({ total: rows.length, records: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch vaccination records.' });
  }
});

// ─── GET /api/vaccinations/:id ───────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT * FROM vaccination_records WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Record not found.' });

    if (req.user.role !== 'admin' && rows[0].patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch record.' });
  }
});

// ─── POST /api/vaccinations ───────────────────────────────
router.post('/', authenticate, [
  body('vaccine_name').trim().notEmpty().withMessage('Vaccine name required'),
  body('date_given').isDate().withMessage('Valid date required (YYYY-MM-DD)'),
  body('dose_number').optional().isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const {
    vaccine_name, dose_number = 1, date_given,
    given_at, administered_by, next_due_date, lot_number, notes
  } = req.body;

  const patientId = req.user.id;

  try {
    const [result] = await pool.query(`
      INSERT INTO vaccination_records
        (patient_id, vaccine_name, dose_number, date_given, given_at, administered_by, next_due_date, lot_number, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [patientId, vaccine_name, dose_number, date_given,
        given_at || null, administered_by || null,
        next_due_date || null, lot_number || null, notes || null]);

    res.status(201).json({
      message: 'Vaccination record added.',
      recordId: result.insertId
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to add record.' });
  }
});

// ─── PUT /api/vaccinations/:id ───────────────────────────
router.put('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT * FROM vaccination_records WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Record not found.' });
    if (req.user.role !== 'admin' && rows[0].patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const r = rows[0];
    const {
      vaccine_name = r.vaccine_name,
      dose_number = r.dose_number,
      date_given = r.date_given,
      given_at = r.given_at,
      administered_by = r.administered_by,
      next_due_date = r.next_due_date,
      lot_number = r.lot_number,
      notes = r.notes
    } = req.body;

    await pool.query(`
      UPDATE vaccination_records
      SET vaccine_name=?, dose_number=?, date_given=?, given_at=?, administered_by=?,
          next_due_date=?, lot_number=?, notes=?
      WHERE id=?
    `, [vaccine_name, dose_number, date_given, given_at, administered_by, next_due_date, lot_number, notes, id]);

    res.json({ message: 'Vaccination record updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update record.' });
  }
});

// ─── DELETE /api/vaccinations/:id ────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT patient_id FROM vaccination_records WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Record not found.' });
    if (req.user.role !== 'admin' && rows[0].patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await pool.query('DELETE FROM vaccination_records WHERE id = ?', [id]);
    res.json({ message: 'Vaccination record deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete record.' });
  }
});

export default router;
