# Hướng Dẫn Deploy Module Hóa Đơn (Render + Vercel + MongoDB Atlas)

## 1. MongoDB Atlas
- Tạo Cluster M0, bật Network Access `0.0.0.0/0`, lấy chuỗi `MONGO_URI`.

## 2. Backend (`server/` trên Render)
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`
- Biến môi trường: `PORT=5000`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`.

## 3. Frontend (`client/` trên Vercel)
- Framework: `Vite`
- Root Directory: `client`
- Build Command: `npm run build`
- Output Directory: `dist`
- Biến môi trường: `VITE_API_URL=https://<render-domain>.onrender.com`
