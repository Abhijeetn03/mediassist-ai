/**
 * Appointments Routes — /api/appointments
 * GET    /api/appointments           — Get MY appointments
 * GET    /api/appointments/:id       — Get single appointment
 * POST   /api/appointments           — Book appointment
 * PUT    /api/appointments/:id       — Update appointment
 * PATCH  /api/appointments/:id/status — Change status only
 * DELETE /api/appointments/:id       — Cancel/delete
 */
import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../db.js';
import { authenticate } from './auth.js';

const router = express.Router();

// ─── GET /api/appointments ────────────────────────────────
router.get('/', authenticate, async (req, res) => {
  try {
    let query, params;
    if (req.user.role === 'admin') {
      // Admin sees all
      query = `SELECT a.*, u.name AS patient_name, u.phone AS patient_phone
               FROM appointments a JOIN users u ON u.id = a.patient_id
               ORDER BY a.appointment_date DESC, a.appointment_time DESC`;
      params = [];
    } else {
      // Patient sees only their own
      query = `SELECT * FROM appointments WHERE patient_id = ? ORDER BY appointment_date DESC`;
      params = [req.user.id];
    }
    const [rows] = await pool.query(query, params);
    res.json({ total: rows.length, appointments: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointments.' });
  }
});

// ─── GET /api/appointments/:id ────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });

    const appt = rows[0];
    if (req.user.role !== 'admin' && appt.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch appointment.' });
  }
});

// ─── POST /api/appointments ───────────────────────────────
router.post('/', authenticate, [
  body('appointment_date').isDate().withMessage('Valid date required (YYYY-MM-DD)'),
  body('appointment_time').matches(/^\d{2}:\d{2}$/).withMessage('Valid time required (HH:MM)'),
  body('reason').optional().trim()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { doctor_name, clinic_id, appointment_date, appointment_time, reason, notes } = req.body;
  const patientId = req.user.id;

  try {
    const [result] = await pool.query(`
      INSERT INTO appointments (patient_id, doctor_name, clinic_id, appointment_date, appointment_time, reason, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [patientId, doctor_name || null, clinic_id || null, appointment_date, appointment_time, reason || null, notes || null]);

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointmentId: result.insertId,
      date: appointment_date,
      time: appointment_time
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to book appointment.' });
  }
});

// ─── PUT /api/appointments/:id ────────────────────────────
router.put('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });

    const appt = rows[0];
    if (req.user.role !== 'admin' && appt.patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const { doctor_name, clinic_id, appointment_date, appointment_time, reason, notes, status } = req.body;
    await pool.query(`
      UPDATE appointments
      SET doctor_name=?, clinic_id=?, appointment_date=?, appointment_time=?, reason=?, notes=?, status=?, updated_at=NOW()
      WHERE id=?
    `, [
      doctor_name || appt.doctor_name,
      clinic_id || appt.clinic_id,
      appointment_date || appt.appointment_date,
      appointment_time || appt.appointment_time,
      reason || appt.reason,
      notes || appt.notes,
      status || appt.status,
      id
    ]);

    res.json({ message: 'Appointment updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update appointment.' });
  }
});

// ─── PATCH /api/appointments/:id/status ──────────────────
router.patch('/:id/status', authenticate, [
  body('status').isIn(['scheduled','completed','cancelled','no_show']).withMessage('Invalid status')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const id = parseInt(req.params.id);
  const { status } = req.body;

  try {
    const [rows] = await pool.query('SELECT patient_id FROM appointments WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });
    if (req.user.role !== 'admin' && rows[0].patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await pool.query('UPDATE appointments SET status=?, updated_at=NOW() WHERE id=?', [status, id]);
    res.json({ message: `Appointment status updated to '${status}'.` });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

// ─── DELETE /api/appointments/:id ────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  try {
    const [rows] = await pool.query('SELECT patient_id FROM appointments WHERE id = ?', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found.' });
    if (req.user.role !== 'admin' && rows[0].patient_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await pool.query('DELETE FROM appointments WHERE id = ?', [id]);
    res.json({ message: 'Appointment deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete appointment.' });
  }
});

export default router;
