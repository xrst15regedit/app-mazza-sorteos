import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { solveSecretSanta } from './solver.js';
import {
  createDraw,
  deleteDraw,
  getAdminDraw,
  getParticipantByToken,
  getPublicDraw,
  getSavedReceipt,
  reshuffleDraw,
  revealParticipant,
  unlockParticipant,
  updateParticipantWishlist,
} from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'MazzaSorteos', version: '2.0.0' });
});

// Validate exclusions feasibility in Step 2
app.post('/api/draws/validate-exclusions', (req, res) => {
  const { participants = [], exclusions = {} } = req.body || {};
  const cleanNames = participants.map((n) => String(n || '').trim()).filter(Boolean);
  if (cleanNames.length < 3) {
    return res.json({ valid: false, message: 'Se necesitan al menos 3 participantes.' });
  }
  const solution = solveSecretSanta(cleanNames, exclusions);
  if (!solution) {
    return res.json({
      valid: false,
      message:
        'Las exclusiones seleccionadas no permiten completar un sorteo válido. Intenta quitar alguna exclusión.',
    });
  }
  return res.json({ valid: true });
});

// Create a new Secret Santa draw
app.post('/api/draws', (req, res) => {
  try {
    const draw = createDraw(req.body || {});
    const adminView = getAdminDraw(draw.code, draw.adminToken);
    res.status(201).json(adminView);
  } catch (err) {
    res.status(400).json({ error: err.message || 'No se pudo crear el sorteo.' });
  }
});

// Public draw info for /join (never exposes assignments!)
app.get('/api/draws/:code', (req, res) => {
  const draw = getPublicDraw(req.params.code);
  if (!draw) {
    return res.status(404).json({ error: 'Este sorteo no existe o fue eliminado.' });
  }
  res.json(draw);
});

// Individual participant invite lookup
app.get('/api/draws/:code/participant/:token', (req, res) => {
  const info = getParticipantByToken(req.params.code, req.params.token);
  if (!info) {
    return res.status(404).json({ error: 'Enlace de invitación inválido o eliminado.' });
  }
  res.json(info);
});

// Reveal Secret Santa (one-time anti-cheat lock)
app.post('/api/draws/:code/reveal', (req, res) => {
  const { participantId, participantToken } = req.body || {};
  const result = revealParticipant(req.params.code, { participantId, participantToken });
  if (result.status !== 200) {
    return res.status(result.status).json({
      error: result.error,
      alreadyRevealed: Boolean(result.alreadyRevealed),
    });
  }
  res.json(result.data);
});

// Retrieve saved receipt for the participant's own device
app.post('/api/draws/:code/receipt', (req, res) => {
  const { participantId, receiptToken } = req.body || {};
  const result = getSavedReceipt(req.params.code, { participantId, receiptToken });
  if (result.status !== 200) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json(result.data);
});

// Save or update participant's gift wishlist / hints
app.post('/api/draws/:code/wishlist', (req, res) => {
  const { participantId, receiptToken, wishlist } = req.body || {};
  const result = updateParticipantWishlist(req.params.code, {
    participantId,
    receiptToken,
    wishlist,
  });
  if (result.status !== 200) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json(result.data);
});

// Organizer admin dashboard data
app.get('/api/draws/:code/admin/:adminToken', (req, res) => {
  const data = getAdminDraw(req.params.code, req.params.adminToken);
  if (!data) {
    return res.status(404).json({ error: 'Panel de organizador no encontrado o enlace inválido.' });
  }
  res.json(data);
});

// Organizer unlock single participant
app.post('/api/draws/:code/admin/:adminToken/unlock', (req, res) => {
  const { participantId } = req.body || {};
  const result = unlockParticipant(req.params.code, req.params.adminToken, participantId);
  if (result.status !== 200) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json(result.data);
});

// Organizer reshuffle all assignments
app.post('/api/draws/:code/admin/:adminToken/reshuffle', (req, res) => {
  const result = reshuffleDraw(req.params.code, req.params.adminToken);
  if (result.status !== 200) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json(result.data);
});

// Organizer delete draw
app.delete('/api/draws/:code/admin/:adminToken', (req, res) => {
  const result = deleteDraw(req.params.code, req.params.adminToken);
  if (result.status !== 200) {
    return res.status(result.status).json({ error: result.error });
  }
  res.json({ ok: true });
});

// Serve built frontend static files
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'Endpoint no encontrado' });
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`MazzaSorteos v2.0 activo en http://localhost:${PORT}`);
});
