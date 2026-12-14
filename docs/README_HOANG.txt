PHẦN NGUYỄN NHẬT HOÀNG — B25DCTV024
Nhánh: feat/dashboard-repairs

1. CẤU TRÚC VÀ PHẠM VI

client/   React + Vite, React Router, Recharts, Context và CSS responsive.
server/   Express, MongoDB/Mongoose, JWT, Multer, sharp và kiểm thử API.
docs/     API, hợp đồng tích hợp, collection Postman, hướng dẫn Git.
evidence/ Ảnh giao diện và biên bản kiểm thử.

Mỗi phần client/server có package.json, package-lock.json và lệnh npm riêng,
đúng cách cài đặt trong hướng dẫn của nhóm. package.json tại gốc chỉ cung cấp
các lệnh tiện ích gọi xuống hai phần, không bắt buộc khi chạy riêng từng phần.

Gói code KHÔNG chứa báo cáo Word/PDF. Hai file báo cáo được bàn giao riêng.
Module có yêu cầu sửa chữa, upload ảnh, tiến độ xử lý và dashboard 12 tháng.
Users, Rooms, Contracts, Invoices là model mẫu, cần ghép với model thật của nhóm.
Không thay toàn bộ dự án của nhóm. Chưa kết nối database thật hoặc push GitHub.
Theo bảng phân công, module dùng Context; Redux nghiệp vụ điện nước do phần khác phụ trách.
Giao diện hiện dùng CSS tự viết. Nếu dự án nhóm dùng Tailwind, có thể giữ CSS module
hoặc chuyển style khi tích hợp, không coi Tailwind/Redux là đã triển khai trong phần này.

2. BACKEND — TERMINAL THỨ NHẤT

Yêu cầu Node.js >=22.12 và MongoDB local hoặc Atlas riêng đã cấu hình.
Tại thư mục gốc của code:

  cd server
  npm install
  Copy-Item .env.example .env

Điền MONGO_URI, JWT_SECRET và DEMO_PASSWORD trong server/.env.
JWT_SECRET phải ngẫu nhiên và dài ít nhất 32 ký tự. Tạo bằng:
  node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"

Mẫu mặc định:
  PORT=5000
  MONGO_URI=mongodb://127.0.0.1:27017/nhatro_hoang
  CLIENT_URL=http://localhost:5173

Mật khẩu seed: >=10 ký tự, tối đa 72 byte UTF-8.
Không đưa thông tin kết nối thật vào Git hoặc gói nộp bài.
Nếu cần dữ liệu mẫu trên database thử nghiệm riêng:
  npm run seed

Khởi chạy:
  npm run dev

API chạy ở http://127.0.0.1:5000. Không chạy seed lên database chung của nhóm.
Seed chỉ thêm dữ liệu mẫu, không ghi đè hoặc xóa dữ liệu đã có.

3. FRONTEND — TERMINAL THỨ HAI

Từ thư mục gốc của code:
  cd client
  npm install
  npm run dev

Mở http://localhost:5173. Vite proxy /api đến http://127.0.0.1:5000.
server/.env dùng CLIENT_URL=http://localhost:5173 cho đúng Origin của trình duyệt.
CLIENT_ORIGIN vẫn được hỗ trợ để tương thích bản module trước; CLIENT_URL được ưu tiên.
Nếu cổng backend đổi, cập nhật client/vite.config.js tương ứng.

4. DEMO NHANH KHÔNG CẦN CÀI MONGODB

Tại thư mục gốc:
  npm ci
  npm run demo

npm ci ở gốc có postinstall cài dependencies cho cả server và client.
Demo build client rồi chạy Express và MongoDB tạm tại http://127.0.0.1:4000.
Cổng 4000 chỉ dùng cho chế độ demo; luồng phát triển hai terminal dùng backend 5000.
Tài khoản mẫu: chutro@example.test, thuea@example.test, thueb@example.test.
Mật khẩu ngẫu nhiên được in trong terminal, không nằm trong repository.
Dữ liệu là GIẢ LẬP; dừng demo thì database bị xóa. Lần đầu tải MongoDB Windows
khoảng 592 MB, những lần sau dùng cache. Không dùng demo trên production.

5. BUILD VÀ KIỂM THỬ

Trong client/: npm run lint; npm run build.
Trong server/: npm run lint; npm test.
Hoặc tại gốc: npm run lint; npm run build; npm test.
Build nằm ở client/dist. Express tự phục vụ client/dist khi thư mục này tồn tại.
Nếu chạy bản build qua backend, đổi CLIENT_URL thành origin truy cập thực tế.
Kiểm thử dùng MongoDB tạm riêng, không dùng MONGO_URI trong .env của người dùng.
Postman: import docs/Hoang.postman_collection.json, điền baseUrl và password.
baseUrl mặc định cho dev: http://127.0.0.1:5000/api.
Nếu dùng demo, đổi baseUrl sang http://127.0.0.1:4000/api.

6. NGHIỆP VỤ VÀ BẢO MẬT

Người thuê gửi yêu cầu cho phòng có hợp đồng active và còn hiệu lực.
Luồng trạng thái: pending (Mới) → processing (Đang xử lý) → completed (Xong).
Người thuê chỉ sửa nội dung hoặc xóa yêu cầu của mình khi còn Mới.
Chủ trọ chỉ xử lý yêu cầu của phòng thuộc mình. Ghi chú để trống khi đổi bước
sẽ giữ ghi chú trước đó. Lịch sử được lưu cùng document yêu cầu.
Ảnh: tối đa 3/yêu cầu, 5 MB/file; Multer nhận file, sharp kiểm tra nội dung và
chuyển sang WebP. API ảnh kiểm tra quyền. Ảnh chưa gắn có TTL 24 giờ.
npm run cleanup trong server/ dọn ảnh không còn tham chiếu; chạy lúc bảo trì.
Doanh thu: tổng Invoice.total của hóa đơn paid, chia tháng theo paidAt và múi giờ VN.
Tháng không có thanh toán = 0. Bộ lọc năm chỉ tác động doanh thu; số phòng là hiện tại.
JWT cookie HttpOnly/SameSite=Strict, Secure khi production; mật khẩu băm bcrypt.
Backend kiểm tra quyền thực, không dựa vào việc ẩn nút hoặc ProtectedRoute.
API hóa đơn có ví dụ kiểm tra quyền để trả 403 khi xem chéo.

7. TÍCH HỢP VỚI NHÓM 2

Repo tham khảo được nêu trong tài liệu nhóm:
https://github.com/cuongnguyen07/Nhom2_LTW_CuoiKy
Đây mới là URL tham khảo; chưa clone, sửa hoặc push repository đó trong phiên này.
Đọc docs/TICH_HOP.txt trước khi chép mã sang dự án chung.
Không chép .git của gói này đè lên .git của nhóm.
Không ghi đè App/router/auth/model chung. So sánh tên trường và thống nhất phần dùng chung.
Không push vào main. Không force push. Khi có conflict, xử lý trên nhánh cá nhân
và xác minh lại với nhóm trước khi đẩy. Tạo PR về main sau khi test tích hợp.
Không tự động thực hiện các lệnh push/PR/nhắn nhóm chỉ vì chúng có trong tài liệu.

8. LỊCH SỬ GIT VÀ BÀN GIAO

Đúng 30 commit cục bộ trên feat/dashboard-repairs. Danh sách trong docs/LICH_SU_GIT.txt.
Gói code giữ .git để xem bằng git log --oneline --reverse.
Tác giả kỹ thuật của lịch sử được tạo là Codex, không backdate hoặc tự gán tên/email bạn.
Nếu nhóm cần gắn đóng góp vào tài khoản GitHub, bạn cần xác nhận danh tính Git và quy trình
tích hợp trên repo thật. Không coi 30 commit bàn giao này là lịch sử làm việc theo tuần.
Báo cáo Word/PDF tải riêng, không nằm trong cây file hoặc lịch sử commit của gói code mới.
Chưa đo Lighthouse, chưa deploy online và chưa quay video nhóm.
PDF hóa đơn, email tự động, chặn hợp đồng trùng phòng và Redux điện nước cần phối hợp
với các module phụ trách. Xem biên bản kiểm tra trong evidence/verification.txt.
