const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth);

// GET /feed — feed propio + amigos
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT f.id, f.text, f.reactions, f.created_at,
             u.name as author_name, u.id as author_id,
             i.equipped
      FROM feed_items f
      JOIN users u ON u.id=f.user_id
      LEFT JOIN inventory i ON i.user_id=f.user_id
      WHERE f.user_id=$1
         OR f.user_id IN (SELECT friend_id FROM friends WHERE user_id=$1)
      ORDER BY f.created_at DESC
      LIMIT 50`, [req.userId]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: 'Error al obtener feed' }); }
});

// POST /feed — publicar item
router.post('/', async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: 'Texto requerido' });
  try {
    const { rows } = await db.query(
      'INSERT INTO feed_items (user_id,text) VALUES ($1,$2) RETURNING *',
      [req.userId, text]
    );
    res.status(201).json(rows[0]);
  } catch (e) { res.status(500).json({ error: 'Error al publicar' }); }
});

// POST /feed/:id/react — reaccionar
router.post('/:id/react', async (req, res) => {
  const { emoji } = req.body;
  if (!emoji) return res.status(400).json({ error: 'Emoji requerido' });
  try {
    await db.query(`
      UPDATE feed_items
      SET reactions = jsonb_set(
        reactions,
        array[$1],
        (COALESCE(reactions->$1,'0')::int + 1)::text::jsonb
      )
      WHERE id=$2`, [emoji, req.params.id]);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: 'Error al reaccionar' }); }
});

module.exports = router;
