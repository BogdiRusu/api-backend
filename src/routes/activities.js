const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();
router.use(auth); // todas las rutas requieren autenticación

// GET /activities — historial del usuario
router.get('/', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, type, title, started_at, ended_at, duration_s,
              distance_m, avg_pace_s, avg_speed, elevation_m
       FROM activities
       WHERE user_id = $1
       ORDER BY started_at DESC
       LIMIT 50`,
      [req.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('Get activities error:', err);
    res.status(500).json({ error: 'Error al obtener actividades' });
  }
});

// GET /activities/:id — detalle con puntos GPS
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT * FROM activities WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Actividad no encontrada' });

    const { rows: points } = await db.query(
      'SELECT lat, lng, altitude, speed, recorded_at FROM gps_points WHERE activity_id = $1 ORDER BY recorded_at ASC',
      [req.params.id]
    );

    res.json({ ...rows[0], gps_points: points });
  } catch (err) {
    console.error('Get activity error:', err);
    res.status(500).json({ error: 'Error al obtener la actividad' });
  }
});

// POST /activities — crear actividad con sus puntos GPS
router.post('/', async (req, res) => {
  const { type, title, started_at, ended_at, duration_s, distance_m,
          avg_pace_s, avg_speed, elevation_m, gps_points } = req.body;

  if (!type || !started_at) {
    return res.status(400).json({ error: 'Tipo y fecha de inicio son obligatorios' });
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `INSERT INTO activities
         (user_id, type, title, started_at, ended_at, duration_s, distance_m, avg_pace_s, avg_speed, elevation_m)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [req.userId, type, title, started_at, ended_at, duration_s,
       distance_m, avg_pace_s, avg_speed, elevation_m]
    );
    const activity = rows[0];

    // Insertar puntos GPS en lote
    if (gps_points && gps_points.length > 0) {
      const values = gps_points.map((_, i) =>
        `($1, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4}, $${i * 4 + 5})`
      ).join(', ');

      const params = [activity.id, ...gps_points.flatMap(p =>
        [p.lat, p.lng, p.altitude ?? null, p.recorded_at]
      )];

      await client.query(
        `INSERT INTO gps_points (activity_id, lat, lng, altitude, recorded_at) VALUES ${values}`,
        params
      );
    }

    await client.query('COMMIT');
    res.status(201).json(activity);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create activity error:', err);
    res.status(500).json({ error: 'Error al guardar la actividad' });
  } finally {
    client.release();
  }
});

// DELETE /activities/:id
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM activities WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Actividad no encontrada' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Error al eliminar la actividad' });
  }
});

module.exports = router;
