# BÁO CÁO NHÁNH `feat/utilities`

# ĐỀ TÀI: QUẢN LÝ CHỈ SỐ ĐIỆN - NƯỚC

> Phạm vi tài liệu này chỉ bám theo nhánh `feat/utilities`. Các collection/API của nhánh auth, rooms, contracts, invoices hoặc dashboard/repairs không được đưa vào các danh mục chính của báo cáo.

## 1. Phạm vi nhánh

Nhánh `feat/utilities` thực hiện luồng:

- lấy danh sách phòng đang thuê;
- lấy chỉ số điện/nước theo tháng/năm;
- nhập chỉ số điện/nước mới;
- tính tiêu thụ điện/nước trên giao diện;
- lưu hàng loạt các chỉ số hợp lệ.

Các tệp trọng tâm:

- `client/src/pages/BulkUtilityPage.jsx`
- `client/src/store/utilitySlice.js`
- `client/src/store/store.js`
- `server/controllers/utilityController.js`
- `server/routes/utilityRoutes.js`
- `server/models/UtilityReading.js`
- `server/models/Room.js`

## 2. Collection liên quan trực tiếp đến utilities

Code của nhánh utilities trực tiếp sử dụng hai collection:

1. `Room`: xác định phòng đang được thuê và thông tin hiển thị.
2. `UtilityReading`: lưu chỉ số điện/nước theo phòng/tháng/năm.

Collection `Invoice` có tham chiếu tới `UtilityReading` trong repository, nhưng nhánh `feat/utilities` hiện không triển khai controller/route hóa đơn; vì vậy không đưa Invoice vào danh sách API/CSDL chính của nhánh.

Tương tự, `User`, `BoardingHouse`, `Contract`, `MaintenanceRequest` và `Contact` không được trình bày như collection triển khai của nhánh utilities.

### 2.1. Room

Nhánh utilities truy vấn:

- trạng thái phòng bằng các giá trị `Đang thuê`, `occupied`, `OCCUPIED`;
- `_id` để liên kết chỉ số;
- `roomNumber` hoặc `name` để hiển thị tên phòng.

Schema thực tế trong `server/models/Room.js`:

| Trường | Kiểu | Ràng buộc/ghi chú |
|---|---|---|
| `boardingHouseId` | ObjectId -> BoardingHouse | bắt buộc |
| `roomNumber` | String | bắt buộc |
| `price` | Number | bắt buộc, >= 0 |
| `area` | Number | bắt buộc, >= 1 |
| `electricityPrice` | Number | mặc định 3500 |
| `waterPrice` | Number | mặc định 20000 |
| `serviceFee` | Number | mặc định 100000 |
| `status` | String | enum `Trống`, `Đang thuê`, `Đang sửa` |
| `description` | String | mặc định rỗng |
| `images` | Array<String> | danh sách ảnh |
| `createdAt`, `updatedAt` | Date | timestamps |

Chú ý: controller utilities sử dụng thêm giá trị trạng thái `occupied` và `OCCUPIED`, trong khi enum thực tế của model `Room` là `Trống`, `Đang thuê`, `Đang sửa`.

### 2.2. UtilityReading

| Trường | Kiểu | Ràng buộc/ghi chú |
|---|---|---|
| `roomId` | ObjectId -> Room | bắt buộc |
| `month` | Number | bắt buộc, 1-12 |
| `year` | Number | bắt buộc |
| `oldElectricity` | Number | bắt buộc, >= 0, số nguyên |
| `newElectricity` | Number | bắt buộc, >= 0, số nguyên |
| `oldWater` | Number | bắt buộc, >= 0 |
| `newWater` | Number | bắt buộc, >= 0 |
| `createdAt`, `updatedAt` | Date | timestamps |

Ràng buộc nghiệp vụ:

- `newElectricity >= oldElectricity`;
- `newWater >= oldWater`;
- index unique `{ roomId, month, year }`.

Quan hệ trực tiếp:

```text
Room 1 --- n UtilityReading
        UtilityReading.roomId -> Room._id
```

## 3. Giải thích phạm vi CSDL theo yêu cầu 7 collection

Nếu yêu cầu tổng hợp của đề bài bắt buộc mô tả 7 collections cho toàn hệ thống, phần đó thuộc báo cáo tổng hợp của các nhánh/tất cả nhóm, không phải riêng nhánh utilities. Repository hiện có nhiều model, nhưng không nên gom API hoặc CSDL của các nhánh khác vào báo cáo utilities vì trái với phạm vi nhánh của thành viên.

Do đó, với nhánh utilities:

- collection được triển khai/sử dụng trực tiếp: `Room`, `UtilityReading`;
- collection tham chiếu gián tiếp hoặc thuộc nhánh khác không trình bày trong phần chính;
- báo cáo tổng hợp 7 collection phải do nhóm ghép các model thật của từng nhánh vào tài liệu chung.

## 4. API thuộc nhánh utilities

Các endpoint dưới đây được mount từ `server/index.js` qua `utilityRoutes.js`.

### 4.1. Lấy chỉ số theo tháng/năm

| Nội dung | Chi tiết |
|---|---|
| Method/URL | `GET /api/utilities` |
| Query | `month` 1-12; `year` 2000-2100 |
| Mặc định | Nếu không truyền, dùng tháng/năm hiện tại |
| Quyền truy cập trong code | Chưa có middleware auth/authorization |

Request:

```http
GET /api/utilities?month=12&year=2026
```

Response `200`:

```json
{
  "month": 12,
  "year": 2026,
  "items": [
    {
      "roomId": "ObjectId",
      "roomName": "Tên hoặc số phòng",
      "oldElectricity": 0,
      "newElectricity": "",
      "oldWater": 0,
      "newWater": "",
      "isSaved": false
    }
  ]
}
```

Status hiện xử lý:

- `200`: tải dữ liệu thành công;
- `400`: tháng/năm không hợp lệ;
- `500`: lỗi server khi truy vấn.

### 4.2. Lưu chỉ số điện/nước hàng loạt

| Nội dung | Chi tiết |
|---|---|
| Method/URL | `POST /api/utilities/bulk` |
| Content-Type | `application/json` |
| Quyền truy cập trong code | Chưa có middleware auth/authorization |

Request:

```json
{
  "month": 12,
  "year": 2026,
  "readings": [
    {
      "roomId": "64xxxxxxxxxxxxxxxxxxxxxx",
      "newElectricity": 123,
      "newWater": 45.5
    }
  ]
}
```

Response `200`:

```json
{
  "message": "Đã lưu thành công chỉ số điện nước cho n phòng!"
}
```

Response `400`:

```json
{
  "message": "Có dòng nhập chỉ số không hợp lệ. Vui lòng kiểm tra lại.",
  "rowErrors": {
    "roomId": {
      "newElectricity": "Thông báo lỗi",
      "newWater": "Thông báo lỗi"
    }
  }
}
```

Status hiện xử lý:

- `200`: lưu thành công;
- `400`: dữ liệu tháng/năm/danh sách không hợp lệ; phòng trùng hoặc không hợp lệ; chỉ số thiếu/âm; điện không nguyên; chỉ số mới nhỏ hơn chỉ số cũ;
- `500`: lỗi server.

Không đưa `/api/health` vào danh mục chính của báo cáo utilities vì đây là API kiểm tra server chung, không thuộc riêng nghiệp vụ utilities.

## 5. Luồng xử lý utilities

1. Frontend lấy `month`, `year`.
2. Backend truy vấn phòng đang thuê.
3. Backend truy vấn chỉ số tháng đang chọn và tháng trước.
4. Chỉ số cũ được lấy từ bản ghi hiện tại; nếu chưa có thì lấy từ bản ghi tháng trước; nếu không có thì mặc định 0.
5. Frontend hiển thị dữ liệu và cho phép nhập chỉ số mới.
6. Redux validate từng dòng.
7. Backend validate lại toàn request.
8. Request hợp lệ được lưu bằng `UtilityReading.bulkWrite(...)`.

## 6. Công nghệ và trạng thái implementation

### 6.1. Redux Toolkit

`utilitySlice.js` dùng `createSlice`, `createAsyncThunk`, reducers và extra reducers để quản lý danh sách, trạng thái tải/lưu, lỗi dòng và thông báo.

### 6.2. Axios

Frontend gọi:

- `GET /api/utilities`;
- `POST /api/utilities/bulk`.

Base URL mặc định `http://localhost:5000`, có thể cấu hình bằng `VITE_API_URL`.

### 6.3. useDebounce

Nhánh hiện không tìm thấy hook `useDebounce`. Giao diện lấy lại dữ liệu khi `month/year` thay đổi, chưa có debounce.

### 6.4. Tính hóa đơn server

Nhánh utilities chưa triển khai tính hóa đơn server. Chức năng hiện chủ yếu đọc/lưu chỉ số. Nếu báo cáo yêu cầu tính hóa đơn, cần mô tả đây là phần thuộc nhánh invoices hoặc bổ sung triển khai riêng.

### 6.5. MongoDB Aggregation Pipeline

Không tìm thấy Aggregation Pipeline trong controller utilities. Không nên ghi đã triển khai.

## 7. Nội dung còn thiếu của riêng nhánh utilities

- tài liệu API đầy đủ hơn cho hai endpoint;
- xác thực/phân quyền và status `401/403`;
- bổ sung `useDebounce` nếu đề yêu cầu bắt buộc;
- kiểm tra lại dữ liệu trạng thái phòng (`occupied`/`OCCUPIED` so với enum model);
- test cho controller/UI;
- tài liệu CSDL 7 collection phải là báo cáo tổng hợp của cả nhóm, không phải riêng utilities.

## 8. Kết luận

Nhánh `feat/utilities` đã triển khai luồng xem và lưu chỉ số điện/nước theo phòng/tháng/năm, sử dụng `Room` và `UtilityReading`, cùng hai endpoint `/api/utilities` và `/api/utilities/bulk`. Báo cáo cần tránh đưa collection/API của nhóm khác vào phần riêng của nhánh utilities.
