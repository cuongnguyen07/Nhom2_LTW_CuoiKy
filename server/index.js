import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import utilityRoutes from './routes/utilityRoutes.js';
import contractRoutes from './routes/contractRoutes.js';
import devAuthRoutes from './routes/devAuthRoutes.js';
import authRoutes from './routes/authRoutes.js';
import tenantRoutes from './routes/tenantRoutes.js';
import invoiceRoutes from './routes/invoiceRoutes.js';
import invoiceDevRoutes from './routes/invoiceDevRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use('/uploads', express.static('uploads'));

app.get('/api/health', (req, res) => {
  res.status(200).json({ message: 'Server Quản lý nhà trọ đang hoạt động!' });
});

app.use('/api/invoices', invoiceRoutes);
app.use('/api/utilities', utilityRoutes);
app.use('/api/contracts', contractRoutes);
if (process.env.NODE_ENV !== 'production') {
  app.use('/api/dev-auth', devAuthRoutes);
  app.use('/api/invoice-dev', invoiceDevRoutes);
}
app.use('/api/auth', authRoutes);
app.use('/api/tenants', tenantRoutes);

app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Lỗi máy chủ nội bộ';

  if (err.code === 11000) {
    statusCode = 409;
    message = 'Dữ liệu hóa đơn của phòng trong tháng này đã tồn tại';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Mã ID không hợp lệ';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors).map((e) => e.message).join('; ');
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
});

const startServer = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server đang chạy tại http://localhost:${PORT}`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
