import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.disable('x-powered-by');

// Basic security headers compatible with Google Sign-In popups
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Health endpoint
app.get('/healthz', (_req, res) => {
  res.status(200).json({ ok: true });
});

// Serve static assets cleanly (explicit allowlist so config/rules/server code aren't exposed)
app.use('/dist', express.static(path.join(__dirname, 'dist'), { maxAge: '1h' }));
app.use('/styles', express.static(path.join(__dirname, 'styles'), { maxAge: '1h' }));
app.get('/assets/itchio_cover.jpg', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(__dirname, 'assets', 'itchio_cover.jpg'));
});

app.get('/robots.txt', (_req, res) => {
  res.sendFile(path.join(__dirname, 'robots.txt'));
});

app.get('/sitemap.xml', (_req, res) => {
  res.sendFile(path.join(__dirname, 'sitemap.xml'));
});

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Fallback for SPA navigation
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Hangul Arcade listening on http://localhost:${PORT}`);
});
