const express = require('express');
const db      = require('../config/db');
const auth    = require('../middleware/auth');

const router = express.Router();
router.use(auth);

// GET /users/me — perfil del usuario autenticado
router.get('/me', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, email, name, avatar_url, created_at FROM users WHERE id = $1',
      [req.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener perfil' });
  }
});

// PATCH /users/me — actualizar nombre
router.patch('/me', async (req, res) => {
  const { name } = req.body;
  if (!name || name.trim().length < 2) {
    return res.status(400).json({ error: 'Nombre inválido' });
  }
  try {
    const { rows } = await db.query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, email, name, avatar_url',
      [name.trim(), req.userId]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Error al actualizar perfil' });
  }
});

module.exports = router;
