require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors({
  origin: [
    'https://ndpr-compliance-scanner.vercel.app',
    'http://localhost:3000',
    'http://127.0.0.1:5500'
  ]
}));
app.use(express.json());

// Catches malformed JSON bodies (e.g. a trailing comma or missing quote)
// before it reaches any route — without this, express.json() throws and
// the default error page is HTML, which breaks any frontend expecting JSON.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.' });
  }
  next(err);
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ndpr-compliance-scanner' });
});

const scanRoutes = require('./routes/scan');
app.use('/scan', scanRoutes);

const batchScanRoutes = require('./routes/batchScan');
app.use('/scan/batch', batchScanRoutes);

// 404 for any route that doesn't exist — otherwise Express returns
// an HTML "Cannot GET/POST ..." page instead of JSON
app.use((req, res) => {
  res.status(404).json({ error: `No route found for ${req.method} ${req.originalUrl}` });
});

// Final safety net: catches any error thrown anywhere in the app that
// wasn't handled locally, so the client always gets JSON, never a crash
// or an HTML stack trace.
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'An unexpected server error occurred.' });
});

app.listen(PORT, () => {
  console.log(`NDPR scanner backend running on http://localhost:${PORT}`);
});