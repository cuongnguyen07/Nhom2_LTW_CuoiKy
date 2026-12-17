# Nhóm 2 - Bài tập lớn Lập trình Web (Đề 4: Quản lý nhà trọ)

## 1. Cấu trúc thư mục
- `client/`: Frontend React (Vite, Tailwind CSS, React Router, Redux Toolkit, Context API)
- `server/`: Backend Node.js, Express, MongoDB (Mongoose)

## 2. Hướng dẫn cài đặt & chạy dự án

### Chạy Backend:
```bash
cd server
npm install
# Tạo file .env dựa trên .env.example rồi chạy:
npm run dev
```

Nếu chưa có MongoDB local/Atlas để phát triển, có thể chạy backend bằng MongoDB tạm thời:

```bash
# Trong server/.env
USE_MEMORY_DB=true

cd server
npm run dev
```

### Chạy Frontend:
```bash
cd client
npm install
npm run dev
```

## 3. Phân công nhánh Git (Mỗi thành viên chỉ push vào nhánh của mình)
- **Nguyễn Việt Cường (B25DCTV010 - Nhóm trưởng):** `feat/auth-tenants`
- **Bùi Công Khải (B25DCTV044):** `feat/rooms-public`
- **Dương Hải Anh (B25DCTV002):** `feat/contracts`
- **Vũ Minh Quân (B25DCTV066):** `feat/utilities`
- **Bùi Huy Hoàng (B25DCTV022):** `feat/invoices`
- **Nguyễn Nhật Hoàng (B25DCTV024):** `feat/dashboard-repairs`

## 4. Quy chuẩn Commit
- `feat: <nội dung>` (Thêm chức năng mới)
- `fix: <nội dung>` (Sửa lỗi)
- `ui: <nội dung>` (Cập nhật giao diện)
- `docs: <nội dung>` (Cập nhật tài liệu)