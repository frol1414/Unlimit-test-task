import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { runPipeline } from './agent/orchestrator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.post('/api/analyze', async (req, res) => {
  const { incident } = req.body;

  if (!incident || typeof incident !== 'string' || incident.trim().length === 0) {
    return res.status(400).json({ error: 'Field "incident" is required and must be a non-empty string.' });
  }

  try {
    const result = await runPipeline(incident.trim());
    res.json(result);
  } catch (err) {
    console.error('[Server] Pipeline error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT);
