import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware for parsing JSON
app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', name: 'Copiador de Diseño Exacto' });
});

app.post('/api/inspect-test', (req, res) => {
  res.json({ ok: true, message: 'Inspect test received', body: req.body });
});

// Serve static files from root directory
app.use(express.static(__dirname));

// Fallback to index.html for root or SPA routing
app.get('*all', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
