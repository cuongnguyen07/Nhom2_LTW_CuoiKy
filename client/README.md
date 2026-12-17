# Frontend quản lý chỉ số điện nước

Ứng dụng React dùng Vite, Redux Toolkit và Tailwind CSS để nhập chỉ số điện,
nước hàng loạt cho các phòng đang thuê.

## Chạy ứng dụng

```bash
npm install
npm run dev
```

Mặc định frontend gọi API tại `http://localhost:5000`. Nếu backend chạy ở địa
chỉ khác, tạo file `.env` trong thư mục `client` và đặt:

```env
VITE_API_URL=http://localhost:5000
```

## Kiểm tra và build

```bash
npm run lint
npm run build
```
