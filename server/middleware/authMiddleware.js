import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Chưa đăng nhập hoặc thiếu token xác thực',
      });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Thiếu cấu hình JWT_SECRET trên server',
      });
    }

    const decoded = jwt.verify(token, secret);
    const userId = decoded.userId || decoded.id || decoded._id;

    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Tài khoản không tồn tại hoặc token không hợp lệ',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Phiên đăng nhập đã hết hạn'
        : 'Token không hợp lệ hoặc đã hết hạn';
    return res.status(401).json({ success: false, message });
  }
};

export const protect = verifyToken;
