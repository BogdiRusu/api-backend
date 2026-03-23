const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth);

// GET /inventory
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query('SELECT * FROM inventory WHERE user_id=$1', [req.userId]);
    if (!rows[0]) {
      const def = { avatars: ['av_mountain'], frames: ['fr_none'], titles: [], themes: ['th_alpine'], equipped: { avatar: 'av_mountain', frame: 'fr_none', title: null, theme: 'th_alpine' } };
      await db.query('INSERT INTO inventory (user_id,avatars,frames,titles,themes,equipped) VALUES ($1,$2,$3,$4,$5,$6)',
        [req.userId, def.avatars, def.frames, def.titles, def.themes, def.equipped]);
      return res.json(def);
    }
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: 'Error al obtener inventario' }); }
});

// PATCH /inventory — añadir item o equipar
router.patch('/', async (req, res) => {
  const { action, type, id } = req.body; // action: 'add' | 'equip'
  if (!action || !type || !id) return res.status(400).json({ error: 'Datos incompletos' });
  try {
    if (action === 'add') {
      const col = type + 's';
      await db.query(
        `UPDATE inventory SET ${col}=array_append(${col},$1) WHERE user_id=$2 AND NOT ($1=ANY(${col}))`,
        [id, req.userId]
      );
    } else if (action === 'equip') {
      await db.query(
        `UPDATE inventory SET equipped=jsonb_set(equipped,'{${type}}',$1) WHERE user_id=$2`,
        [JSON.stringify(id), req.userId]
      );
    }
    const { rows } = await db.query('SELECT * FROM inventory WHERE user_id=$1', [req.userId]);
    res.json(rows[0]);
  } catch (e) { res.status(500).json({ error: 'Error al actualizar inventario' }); }
});

module.exports = router;
