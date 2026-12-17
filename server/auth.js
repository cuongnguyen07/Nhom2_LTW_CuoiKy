import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { User } from './models.js';
import { fail } from './policy.js';
export const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'strict', path: '/' });
export const publicUser = user => ({ id: String(user._id), name: user.name, role: user.role });
export const requireAuth = async (req, _res, next) => {
  let decoded;
  try { decoded = jwt.verify(req.cookies.session || '', process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { fail(401, 'Vui lòng đăng nhập.'); }
  const user = await User.findById(decoded.sub);
  if (!user) fail(401, 'Phiên đăng nhập không hợp lệ.');
  req.user = user; next();
};
export const authRouter = Router();
authRouter.post('/login', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, handler: (_req, res) => res.status(429).json({ success: false, message: 'Thử lại sau 15 phút.' }) }), async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || email.length > 254 || Buffer.byteLength(password, 'utf8') > 72) fail(400, 'Thông tin đăng nhập không hợp lệ; mật khẩu tối đa 72 byte UTF-8.');
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !await bcrypt.compare(password, user.passwordHash)) fail(401, 'Email hoặc mật khẩu không đúng.');
  const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(user._id), expiresIn: '2h', algorithm: 'HS256' });
  res.cookie('session', token, { ...cookieOptions(), maxAge: 7200000 }).json({ success: true, data: publicUser(user) });
});
authRouter.get('/me', requireAuth, (req, res) => res.json({ success: true, data: publicUser(req.user) }));
authRouter.post('/logout', (_req, res) => res.clearCookie('session', cookieOptions()).json({ success: true, data: null }));
