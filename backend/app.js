const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'APIWatch backend is healthy' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/monitors', require('./routes/monitorRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/incidents', require('./routes/incidentRoutes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found' }));
app.use(errorHandler);

module.exports = app;
