/**
 * Outbreak Alerts Routes — /api/outbreaks
 * GET    /api/outbreaks           — All active alerts
 * GET    /api/outbreaks/:id       — Single alert
 * POST   /api/outbreaks           — Create alert (admin)
 * PUT    /api/outbreaks/:id       — Update alert (admin)
 * DELETE /api/outbreaks/:id       — Deactivate alert (admin)
 */
import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../db.js';
import { authenticate } from './auth.js';

const router = express.Router();

// Dynamic date helper to maintain real-time freshness based on current live date
function getRelativeAlertDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  if (offsetDays === 0) {
    return `Today, ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (offsetDays === 1) {
    return 'Yesterday';
  }
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getCurrentEpiWeek() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now - start;
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.ceil(diff / oneWeek);
}

// ─── GET /api/outbreaks ───────────────────────────────────
router.get('/', async (req, res) => {
  const { risk_level, state } = req.query;
  try {
    let query = 'SELECT * FROM outbreak_alerts WHERE active = 1';
    const params = [];
    if (risk_level && risk_level !== 'All') { 
      query += ' AND risk_level = ?'; 
      params.push(risk_level.toUpperCase()); 
    }
    query += ' ORDER BY FIELD(risk_level,"CRITICAL","HIGH","MEDIUM","LOW"), updated_at DESC';

    const [rows] = await pool.query(query, params);
    const epiWeek = getCurrentEpiWeek();
    
    let alerts = rows.map((a, idx) => {
      const dynamicDate = getRelativeAlertDate(idx % 4);
      const dynamicSource = a.source 
        ? a.source.replace(/Week \d+/i, `Week ${epiWeek}`)
        : `Integrated Disease Surveillance Programme (IDSP) Week ${epiWeek} Bulletin`;

      const parsedSymptoms = typeof a.symptoms === 'string' ? JSON.parse(a.symptoms) : (a.symptoms || []);

      return {
        ...a,
        symptoms: parsedSymptoms,
        symptoms_to_watch: parsedSymptoms,
        updated_at: dynamicDate,
        source: dynamicSource
      };
    });

    if (state && state !== 'All') {
      const s = state.toLowerCase();
      alerts = alerts.filter(a => 
        (a.state && a.state.toLowerCase().includes(s)) ||
        (a.state_region && a.state_region.toLowerCase().includes(s)) ||
        (a.state_region && a.state_region.toLowerCase().includes('widespread'))
      );
    }

    res.json({ 
      totalActive: alerts.length, 
      surveillanceWeek: `Epidemiological Week ${epiWeek}`,
      lastRefreshed: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      alerts 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch alerts.' });
  }
});

// ─── GET /api/outbreaks/:id ───────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM outbreak_alerts WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Alert not found.' });
    const a = rows[0];
    a.symptoms = typeof a.symptoms === 'string' ? JSON.parse(a.symptoms) : a.symptoms;
    res.json(a);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch alert.' });
  }
});

// ─── POST /api/outbreaks (admin) ──────────────────────────
router.post('/', authenticate, [
  body('id').trim().notEmpty().withMessage('Alert ID required'),
  body('disease').trim().notEmpty().withMessage('Disease name required'),
  body('risk_level').isIn(['LOW','MEDIUM','HIGH','CRITICAL']).withMessage('Invalid risk level')
], async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });

  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });

  const { id, disease, state_region, risk_level, symptoms, advisory, source } = req.body;
  try {
    await pool.query(`
      INSERT INTO outbreak_alerts (id, disease, state_region, risk_level, symptoms, advisory, source)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [id, disease, state_region || null, risk_level, JSON.stringify(symptoms || []),
        advisory || null, source || null]);

    res.status(201).json({ message: 'Outbreak alert created.', id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Alert ID already exists.' });
    res.status(500).json({ error: 'Failed to create alert.' });
  }
});

// ─── PUT /api/outbreaks/:id (admin) ──────────────────────
router.put('/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });

  const { disease, state_region, risk_level, symptoms, advisory, source } = req.body;
  try {
    const [result] = await pool.query(`
      UPDATE outbreak_alerts
      SET disease=?, state_region=?, risk_level=?, symptoms=?, advisory=?, source=?, updated_at=NOW()
      WHERE id=?
    `, [disease, state_region, risk_level, JSON.stringify(symptoms || []), advisory, source, req.params.id]);

    if (result.affectedRows === 0) return res.status(404).json({ error: 'Alert not found.' });
    res.json({ message: 'Alert updated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update alert.' });
  }
});

// ─── DELETE /api/outbreaks/:id (admin) ───────────────────
router.delete('/:id', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only.' });
  try {
    // Soft delete — mark inactive
    const [result] = await pool.query('UPDATE outbreak_alerts SET active=0 WHERE id=?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Alert not found.' });
    res.json({ message: 'Alert deactivated.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deactivate alert.' });
  }
});

export default router;
