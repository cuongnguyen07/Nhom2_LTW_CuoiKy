import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { authRouter, requireAuth } from './auth.js';
import { repairRouter, uploadRouter, roomRouter } from './repairs.js';
import { dashboardRouter, invoiceRouter } from './dashboard.js';
import { fail } from './policy.js';
export const createApp = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET phải có ít nhất 32 ký tự.');
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { 'img-src': ["'self'", 'data:', 'blob:'] } } }));
  app.use(cookieParser());
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', (req, _res, next) => {
    const requiresJson = ['POST', 'PATCH'].includes(req.method) && !['/uploads', '/uploads/', '/auth/logout', '/auth/logout/'].includes(req.path);
    if (requiresJson && (!req.is('application/json') || !req.body || typeof req.body !== 'object' || Array.isArray(req.body))) fail(400, 'Body phải là một JSON object.');
    // Non-browser API clients may omit Origin. Cross-origin browser writes are rejected.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.headers.origin && req.headers.origin !== (process.env.CLIENT_URL || process.env.CLIENT_ORIGIN)) fail(403, 'Nguồn yêu cầu không được phép.');
    if (req.headers['sec-fetch-site'] === 'cross-site') fail(403, 'Yêu cầu khác website bị từ chối.');
    next();
  });
  app.get('/api/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
  app.use('/api/auth', authRouter);
  app.use('/api/maintenance-requests', requireAuth, repairRouter);
  app.use('/api/uploads', requireAuth, uploadRouter);
  app.use('/api/rooms', requireAuth, roomRouter);
  app.use('/api/dashboard', requireAuth, dashboardRouter);
  app.use('/api/invoices', requireAuth, invoiceRouter);
  app.use('/api', (_req, _res) => fail(404, 'API không tồn tại.'));
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get('/{*path}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }
  app.use((err, _req, res, _next) => {
    const status = err.name === 'MulterError' || ['ValidationError', 'CastError', 'StrictModeError'].includes(err.name) || err.code === 11000 ? 400 : (err.status ?? 500);
    if (status >= 500) console.error(err.message);
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Ảnh tối đa 5 MB.' : status >= 500 ? 'Lỗi hệ thống. Vui lòng thử lại.' : err.message;
    res.status(status).json({ success: false, message });
  });
  return app;
};
