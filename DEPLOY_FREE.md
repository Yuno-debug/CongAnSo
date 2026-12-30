# Hướng dẫn Deploy Miễn Phí 24/7 (DB + Backend Java + iPhone Web PWA + Android APK)

Kiến trúc đóng gói **1 Container duy nhất (`Dockerfile`)** chạy chung cả **Backend Java 21** và **Giao diện Web PWA cho iPhone** trên cùng 1 đường dẫn `https://` — giải quyết triệt để:
- Định vị **GPS tự động** và **Camera quét CCCD** hoạt động đầy đủ trên Safari iPhone.
- Chú và Ban giám khảo mở lúc nào cũng được (**24/7**, không cần bật máy tính cá nhân).
- Không lỗi CORS, không lỗi Mixed Content, **0 đồng chi phí**.

---

## Bước 1: Tạo Database PostgreSQL miễn phí vĩnh viễn trên Neon (3 phút)

1. Vào https://neon.tech → Đăng nhập bằng **GitHub**.
2. Bấm **Create Project**:
   - **Project name:** `donca-kcn-bdp`
   - **Region:** chọn **Asia Pacific (Singapore)** *(tốc độ nhanh nhất cho Việt Nam)*.
   - Bấm **Create Project**.
3. Tại màn hình **Connection string**, chọn tab **Parameters only** (hoặc tách từ chuỗi `postgresql://USER:PASS@HOST/neondb?sslmode=require`) và ghi lại 3 thông số:
   - `SPRING_DATASOURCE_URL` = `jdbc:postgresql://<HOST>/neondb?sslmode=require`
   - `POSTGRES_USER` = `<USER>`
   - `POSTGRES_PASSWORD` = `<PASSWORD>`

*(Lưu ý: Spring Boot sẽ tự động tạo toàn bộ bảng, tài khoản Trưởng đồn / CSKV Khu A & B và kho luật 2026 ngay lần khởi động đầu tiên.)*

---

## Bước 2: Deploy Backend Java + Giao diện iPhone PWA trên Render (5 phút)

1. Vào https://render.com → Đăng nhập bằng **GitHub**.
2. Bấm **New +** → chọn **Blueprint** *(hoặc **Web Service**)* → chọn repo **`Yuno-debug/CongAnSo`** (nhánh `main`).
   - Nếu chọn **Blueprint**, Render tự đọc tệp `render.yaml` và `Dockerfile` đã tạo sẵn.
   - Nếu chọn **Web Service**, cấu hình:
     - **Language:** `Docker`
     - **Region:** `Singapore (Southeast Asia)`
     - **Instance Type:** `Free`
     - **Health Check Path:** `/api/public/health-info`
3. Nhập các biến môi trường (**Environment Variables**):

| Biến | Giá trị |
| :--- | :--- |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<HOST-NEON>/neondb?sslmode=require` |
| `POSTGRES_USER` | `<USER-NEON>` |
| `POSTGRES_PASSWORD` | `<PASSWORD-NEON>` |
| `APP_AI_MODE` | `OPENAI_COMPATIBLE` |
| `APP_AI_BASE_URL` | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `APP_AI_MODEL` | `gemini-3.5-flash-lite` |
| `APP_AI_API_KEY` | `<Gemini API Key trong file .env của bạn>` |
| `APP_JWT_SECRET` | *(Bấm Generate hoặc tự nhập chuỗi bất kỳ dài ≥ 32 ký tự)* |
| `APP_AES_SECRET` | *(Bấm Generate hoặc tự nhập chuỗi mật khẩu mã hóa riêng)* |

4. Bấm **Deploy Web Service** (lần đầu build cả Mobile Web + Java mất khoảng **4–6 phút**).
5. Khi trạng thái chuyển xanh **Live**, bạn sẽ có đường link chính thức dạng:
   **`https://donca-kcn-bacdongphu.onrender.com`**

---

## Bước 3: Nạp 70 Doanh nghiệp KCN lên Cloud DB bảo mật (1 phút)

Vì tệp Excel chứa SĐT thật không đưa lên GitHub:
1. Mở link `https://donca-kcn-bacdongphu.onrender.com` trên máy tính.
2. Vào **Cổng Cán bộ** → Đăng nhập bằng tài khoản **Trưởng Đồn** (`truongdon` / `DonKcn@2026` / OTP `246810`).
3. Chọn tab **DN KCN** → bấm nút **Nạp Excel (.xls)** ở góc trên bên phải.
4. Chọn tệp `docs\Danh sách công ty trong KCN Bắc Đồng Phú.xls` trên máy bạn.
5. Hệ thống tự đọc **70 doanh nghiệp**, **mã hóa AES-256 toàn bộ SĐT** và lưu vĩnh viễn vào Neon PostgreSQL (từ lúc này chú mở lúc nào cũng thấy đủ 70 doanh nghiệp).

---

## Bước 4: Giữ Server thức 24/7 (tránh Render ngủ sau 15 phút)

Render gói miễn phí sẽ tạm ngủ nếu 15 phút không có ai truy cập (khiến người mở sau phải chờ ~40 giây). Để chú bấm vào là mở ngay dưới 1 giây:
1. Vào https://cron-job.org (hoặc https://uptimerobot.com) → tạo tài khoản miễn phí.
2. Tạo 1 lịch chạy (**Create cronjob** / **Add Monitor**):
   - **URL:** `https://donca-kcn-bacdongphu.onrender.com/api/public/health-info`
   - **Tần suất:** mỗi **10 phút** (`Every 10 minutes`).
3. Lưu lại — từ đây hệ thống thức 24/7 miễn phí!

---

## Bước 5: Cài cho iPhone của chú & Xuất file `.apk` cho Android

### A. Trên iPhone của chú (không cần App Store)
1. Gửi link `https://donca-kcn-bacdongphu.onrender.com` qua Zalo.
2. Chú mở bằng **Safari** → bấm nút **Chia sẻ (ô vuông mũi tên lên)** → **Thêm vào MH chính** → bấm **Thêm**.
3. Biểu tượng khiên sao vàng **CA KCN BĐP** hiện trên màn hình chính như app thật, bật được đầy đủ **GPS định vị**, **Camera quét CCCD**, **Google Maps**, **AI**, **Xuất Word**.

### B. Xuất file cài `.apk` cho điện thoại Android (miễn phí qua Expo EAS)
Sau khi đã có link `https://donca-kcn-bacdongphu.onrender.com` ở Bước 2:
1. Mở PowerShell tại `d:\SelfProject\mobile-expo`:
   ```powershell
   npx eas-cli login
   ```
   *(Đăng nhập tài khoản miễn phí tại https://expo.dev)*
2. Sửa `mobile-expo/eas.json` thêm `env.EXPO_PUBLIC_API_URL` trỏ về link Render của bạn, rồi chạy:
   ```powershell
   npx eas-cli build -p android --profile preview
   ```
3. Sau ~10 phút, Expo trả về link tải file **`.apk`** trực tiếp → gửi file `.apk` cho máy Android bấm cài là xong.
