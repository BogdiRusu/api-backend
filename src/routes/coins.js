const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const router = express.Router();
router.use(auth);

// GET /coins — saldo actual
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT balance FROM coins WHERE user_id=$1', [req.userId]
    );
    res.json({ balance: rows[0]?.balance || 0 });
  } catch (e) { res.status(500).json({ error: 'Error al obtener saldo' }); }
});

// POST /coins/add — añadir coins
router.post('/add', async (req, res) => {
  const { amount, reason } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Cantidad inválida' });
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO coins (user_id, balance) VALUES ($1,$2)
       ON CONFLICT (user_id) DO UPDATE SET balance=coins.balance+$2, updated_at=NOW()`,
      [req.userId, amount]
    );
    await client.query(
      'INSERT INTO coin_transactions (user_id,amount,reason) VALUES ($1,$2,$3)',
      [req.userId, amount, reason || null]
    );
    await client.query('COMMIT');
    const { rows } = await db.query('SELECT balance FROM coins WHERE user_id=$1', [req.userId]);
    res.json({ balance: rows[0].balance });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al añadir coins' });
  } finally { client.release(); }
});

// POST /coins/spend — gastar coins
router.post('/spend', async (req, res) => {
  const { amount, reason } = req.body;
  if (!amount || amount <= 0) return res.status(400).json({ error: 'Cantidad inválida' });
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'SELECT balance FROM coins WHERE user_id=$1 FOR UPDATE', [req.userId]
    );
    const balance = rows[0]?.balance || 0;
    if (balance < amount) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'Saldo insuficiente' }); }
    await client.query(
      'UPDATE coins SET balance=balance-$1, updated_at=NOW() WHERE user_id=$2',
      [amount, req.userId]
    );
    await client.query(
      'INSERT INTO coin_transactions (user_id,amount,reason) VALUES ($1,$2,$3)',
      [req.userId, -amount, reason || null]
    );
    await client.query('COMMIT');
    const updated = await db.query('SELECT balance FROM coins WHERE user_id=$1', [req.userId]);
    res.json({ balance: updated.rows[0].balance });
  } catch (e) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Error al gastar coins' });
  } finally { client.release(); }
});

module.exports = router;
