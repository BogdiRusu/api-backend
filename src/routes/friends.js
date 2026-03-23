const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth);

// GET /friends — lista de amigos con stats
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.name, u.email,
             i.equipped,
             COALESCE(c.balance,0) as coins,
             (SELECT COALESCE(SUM(distance_m),0) FROM activities
              WHERE user_id=u.id AND started_at > NOW()-INTERVAL '7 days') as week_distance_m,
             (SELECT COUNT(*) FROM activities WHERE user_id=u.id) as total_activities
      FROM friends f
      JOIN users u ON u.id=f.friend_id
      LEFT JOIN inventory i ON i.user_id=u.id
      LEFT JOIN coins c ON c.user_id=u.id
      WHERE f.user_id=$1
      ORDER BY f.created_at DESC`, [req.userId]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: 'Error al obtener amigos' }); }
});

// POST /friends — añadir amigo por email
router.post('/', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ error: 'Email requerido' });
  try {
    const { rows: found } = await db.query('SELECT id,name,email FROM users WHERE email=$1', [email.toLowerCase()]);
    if (!found[0]) return res.status(404).json({ error: 'Usuario no encontrado' });
    if (found[0].id === req.userId) return res.status(400).json({ error: 'No puedes añadirte a ti mismo' });
    await db.query(
      'INSERT INTO friends (user_id,friend_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.userId, found[0].id]
    );
    res.json({ ok: true, friend: found[0] });
  } catch (e) { res.status(500).json({ error: 'Error al añadir amigo' }); }
});

// DELETE /friends/:friendId
router.delete('/:friendId', async (req, res) => {
  try {
    await db.query('DELETE FROM friends WHERE user_id=$1 AND friend_id=$2', [req.userId, req.params.friendId]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Error al eliminar amigo' }); }
});

// GET /friends/ranking — ranking semanal entre amigos
router.get('/ranking', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT u.id, u.name,
             COALESCE(SUM(a.distance_m),0) as week_distance_m
      FROM (
        SELECT friend_id as uid FROM friends WHERE user_id=$1
        UNION SELECT $1::UUID as uid
      ) ids
      JOIN users u ON u.id=ids.uid
      LEFT JOIN activities a ON a.user_id=u.id AND a.started_at > NOW()-INTERVAL '7 days'
      GROUP BY u.id, u.name
      ORDER BY week_distance_m DESC
      LIMIT 10`, [req.userId]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: 'Error al obtener ranking' }); }
});

module.exports = router;
