const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth);

// GET /achievements
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT ach_id, unlocked_at FROM achievements WHERE user_id=$1', [req.userId]
    );
    res.json(rows.map(r => r.ach_id));
  } catch (e) { res.status(500).json({ error: 'Error al obtener logros' }); }
});

// POST /achievements — desbloquear logro
router.post('/', async (req, res) => {
  const { ach_id } = req.body;
  if (!ach_id) return res.status(400).json({ error: 'ach_id requerido' });
  try {
    await db.query(
      'INSERT INTO achievements (user_id,ach_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.userId, ach_id]
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Error al desbloquear logro' }); }
});

module.exports = router;
