require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// CORS (abierto para evitar problemas en producción)
app.use(cors({
  origin: '*'
}));

app.use(express.json({ limit: '10mb' }));

// ✅ TODAS las rutas bajo /api
app.use('/api/auth',         require('./routes/auth'));
app.use('/api/activities',   require('./routes/activities'));
app.use('/api/users',        require('./routes/users'));
app.use('/api/coins',        require('./routes/coins'));
app.use('/api/inventory',    require('./routes/inventory'));
app.use('/api/friends',      require('./routes/friends'));
app.use('/api/feed',         require('./routes/feed'));
app.use('/api/achievements', require('./routes/achievements'));
app.use('/api/location',     require('./routes/location'));

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', v: '9', ts: new Date() }));

// 404 handler
app.use((req, res) => res.status(404).json({ error: `${req.path} not found` }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 SportApp API v9 en http://localhost:${PORT}`));
