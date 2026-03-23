require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.use('/auth',         require('./routes/auth'));
app.use('/activities',   require('./routes/activities'));
app.use('/users',        require('./routes/users'));
app.use('/coins',        require('./routes/coins'));
app.use('/inventory',    require('./routes/inventory'));
app.use('/friends',      require('./routes/friends'));
app.use('/feed',         require('./routes/feed'));
app.use('/achievements', require('./routes/achievements'));

// Serverless location sharing
app.use('/api/location', require('./routes/location'));

app.get('/health', (_, res) => res.json({ status: 'ok', v: '9', ts: new Date() }));
app.use((req, res) => res.status(404).json({ error: `${req.path} not found` }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 SportApp API v9 en http://localhost:${PORT}`));
