/**
 * Patients Routes — /api/patients
 * GET    /api/patients           — List all patients (admin)
 * GET    /api/patients/:id       — Get patient by user ID
 * POST   /api/patients           — Create patient profile
 * PUT    /api/patients/:id       — Update patient profile
 * DELETE /api/patients/:id       — Delete patient (admin)
 */
import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../db.js';
import { authenticate } from './auth.js';

const router = express.Router();

// ─── GET /api/patients  (admin only) ─────────────────────
router.get('/', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.phone, u.dob, u.gender, u.address,
             p.blood_group, p.allergies, p.chronic_diseases, p.emergency_contact,
             u.created_at
      FROM users u
      LEFT JOIN patients p ON p.user_id = u.id
      WHERE u.role = 'patient'
      ORDER BY u.created_at DESC
    `);
    res.json({ total: rows.length, patients: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patients.' });
  }
});

// ─── GET /api/patients/:id ────────────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  // Users can only view their own profile unless admin
  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  try {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.phone, u.dob, u.gender, u.address,
             p.blood_group, p.allergies, p.chronic_diseases, p.emergency_contact
      FROM users u
      LEFT JOIN patients p ON p.user_id = u.id
      WHERE u.id = ? AND u.role = 'patient'
    `, [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch patient.' });
  }
});

// ─── POST /api/patients ───────────────────────────────────
router.post('/', authenticate, [
  body('blood_group').optional().isIn(['A+','A-','B+','B-','AB+','AB-','O+','O-']),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const userId = req.user.id;
  const { blood_group, allergies, chronic_diseases, emergency_contact } = req.body;
  try {
    // Upsert patient profile
    await pool.query(`
      INSERT INTO patients (user_id, blood_group, allergies, chronic_diseases, emergency_contact)
      VALUES (?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        blood_group = VALUES(blood_group),
        allergies = VALUES(allergies),
        chronic_diseases = VALUES(chronic_diseases),
        emergency_contact = VALUES(emergency_contact)
    `, [userId, blood_group || null, allergies || null, chronic_diseases || null, emergency_contact || null]);

    res.status(201).json({ message: 'Patient profile saved successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save patient profile.' });
  }
});

// ─── PUT /api/patients/:id ────────────────────────────────
router.put('/:id', authenticate, async (req, res) => {
  const id = parseInt(req.params.id);
  if (req.user.role !== 'admin' && req.user.id !== id) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const { name, phone, dob, gender, address, blood_group, allergies, chronic_diseases, emergency_contact } = req.body;
  try {
    // Update users table
    await pool.query(`
      UPDATE users SET name=?, phone=?, dob=?, gender=?, address=?, updated_at=NOW()
      WHERE id=?
    `, [name, phone, dob || null, gender || null, address || null, id]);

    // Update patients table
    await pool.query(`
      UPDATE patients SET blood_group=?, allergies=?, chronic_diseases=?, emergency_contact=?, updated_at=NOW()
      WHERE user_id=?
    `, [blood_group || null, allergies || null, chronic_diseases || null, emergency_contact || null, id]);

    res.json({ message: 'Patient updated successfully.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update patient.' });
  }
});

// ─── DELETE /api/patients/:id (admin only) ────────────────
router.delete('/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
  const id = parseInt(req.params.id);
  try {
    const [result] = await pool.query('DELETE FROM users WHERE id = ? AND role = ?', [id, 'patient']);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Patient not found.' });
    res.json({ message: 'Patient deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete patient.' });
  }
});

export default router;
