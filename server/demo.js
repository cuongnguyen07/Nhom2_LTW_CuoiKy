// Local-only demonstration. The database is temporary and disappears on shutdown.
import { MongoMemoryServer } from 'mongodb-memory-server';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { createApp } from './app.js';
if (process.env.NODE_ENV === 'production') throw new Error('Demo chỉ chạy cục bộ.');
const mongo = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
process.env.MONGO_URI = mongo.getUri();
process.env.JWT_SECRET = randomBytes(48).toString('hex');
process.env.DEMO_PASSWORD = randomBytes(10).toString('base64url');
process.env.CLIENT_ORIGIN = 'http://127.0.0.1:4000';
process.env.NODE_ENV = 'development';
const seed = spawnSync(process.execPath, [fileURLToPath(new URL('./seed.js', import.meta.url))], { env: process.env, stdio: 'inherit' });
if (seed.status !== 0) { await mongo.stop(); process.exit(1); }
await mongoose.connect(process.env.MONGO_URI);
const server = createApp().listen(4000, '127.0.0.1', () => {
  console.log('DEMO tạm thời: http://127.0.0.1:4000');
  console.log(`Mật khẩu demo cho cả 3 tài khoản: ${process.env.DEMO_PASSWORD}`);
});
const stop = () => server.close(async () => { await mongoose.disconnect(); await mongo.stop(); process.exit(0); });
process.on('SIGINT', stop); process.on('SIGTERM', stop);
