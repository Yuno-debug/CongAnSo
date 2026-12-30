# Trợ lý ảo "Công an xã số" (Android APK + iPhone Safari PWA + Java Spring Boot)

Hệ thống dự thi nhóm nghiệp vụ **Công an cấp xã**, thiết kế giao diện đơn giản, vận hành nhẹ nhàng trên di động cho cả **Nhân dân** và **Cán bộ / Chỉ huy Công an xã**, tích hợp AI kèm bảo mật nhiều lớp.

## Cấu trúc dự án

- `docker-compose.yml` — PostgreSQL 16 + `pgvector` (và profile `onprem-ai` chạy Ollama nội bộ).
- `backend-java/` — Java 21 + Spring Boot 3.4:
  - Spring Security + JWT + 2FA OTP + phân quyền địa bàn (CSKV chỉ xem khu vực phụ trách, Chỉ huy xem toàn xã).
  - Mã hóa cột nhạy cảm **AES-256-GCM** tại Database (`AesGcmEncryptor`).
  - Lớp **PII Masking** (`PiiMaskingService`) ẩn CCCD, SĐT, họ tên thành `[CCCD_1]`, `[SDT_1]`, `[HOTEN_1]` trước khi gọi AI và tự lắp lại tại máy chủ.
  - Tự động **xóa metadata EXIF** ảnh người dân tố giác (`ImageSanitizerService`).
  - Nhật ký truy vết chỉ-thêm (**Audit Log**) cho mọi hành động xem/giải che dữ liệu & xuất biên bản.
  - Sinh **Biên bản Word `.docx` chuẩn thể thức** bằng Apache POI (`DocxFormService`).
  - Lớp AI linh hoạt (`LlmClient`): đổi cấu hình `APP_AI_MODE` giữa `MOCK_LOCAL` / `OPENAI_COMPATIBLE` (Gemini, OpenAI) / `OLLAMA` (On-Premise 100%).
- `mobile-expo/` — 1 bộ code React Native (Expo Router) xuất đồng thời:
  - **Android:** file `.apk` cài trực tiếp.
  - **iPhone & Máy tính:** Web **PWA** mở bằng Safari → *Chia sẻ → Thêm vào màn hình chính*.

---

## 1. Chạy Java Backend (Java 21)

### Cách A: Chạy nhanh lập tức (không cần bật Docker — dùng H2 local)
```powershell
$env:JAVA_HOME = "C:\Users\USER\.jdks\ms-21.0.13.0.2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
cd d:\SelfProject\backend-java
& "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.2\plugins\maven-plugin\lib\maven3\bin\mvn.cmd" spring-boot:run "-Dspring-boot.run.profiles=local"
```

### Cách B: Chạy với PostgreSQL + `pgvector` (chuẩn Production/Demo VPS)
1. Bật Docker Desktop, sau đó chạy:
   ```powershell
   cd d:\SelfProject
   docker compose up -d
   ```
2. Chạy Spring Boot với profile mặc định (PostgreSQL):
   ```powershell
   cd d:\SelfProject\backend-java
   & "C:\Program Files\JetBrains\IntelliJ IDEA 2026.1.2\plugins\maven-plugin\lib\maven3\bin\mvn.cmd" spring-boot:run
   ```

### Bật AI thật (Cloud Gemini/OpenAI hoặc Ollama On-Premise)
Copy `.env.example` và truyền biến môi trường trước khi chạy Backend:
- **Dùng Gemini (nhanh, miễn phí/rẻ để demo):**
  ```powershell
  $env:APP_AI_MODE = "OPENAI_COMPATIBLE"
  $env:APP_AI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai"
  $env:APP_AI_API_KEY = "<API_KEY_CUA_BAN>"
  $env:APP_AI_MODEL = "gemini-2.5-flash"
  ```
- **Dùng Ollama On-Premise (100% nội bộ không ra Internet):**
  ```powershell
  docker compose --profile onprem-ai up -d
  docker exec -it caxs-ollama ollama pull qwen2.5:7b
  $env:APP_AI_MODE = "OLLAMA"
  $env:APP_OLLAMA_MODEL = "qwen2.5:7b"
  ```

---

## 2. Chạy & Đóng gói Mobile (Android APK + iPhone Safari PWA)

### Chạy Dev & Test trên trình duyệt / Expo Go
```powershell
cd d:\SelfProject\mobile-expo
npx expo start
```
- Bấm `w` để mở bản Web PWA trên trình duyệt (test giao diện iPhone bằng chế độ Mobile DevTools).
- Hoặc quét QR bằng app **Expo Go** trên điện thoại Android/iPhone.
- Nếu test bằng điện thoại thật: bấm nút **"Cấu hình địa chỉ máy chủ API"** ở cuối màn hình chính để nhập IP LAN (`http://192.168.x.x:8080`) hoặc link HTTPS từ `cloudflared tunnel --url http://localhost:8080`.

### Xuất bản Web PWA cho iPhone (deploy lên Nginx / Cloudflare Pages / Vercel)
```powershell
cd d:\SelfProject\mobile-expo
$env:EXPO_PUBLIC_API_URL = "https://api.ten-mien-cua-ban.vn"
npm run build:web-pwa
```
Toàn bộ file tĩnh nằm trong `mobile-expo/dist/`. Trên iPhone mở link bằng **Safari → Chia sẻ → Thêm vào màn hình chính**.

### Build file `.apk` cài trực tiếp cho Android
```powershell
cd d:\SelfProject\mobile-expo
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

---

## 3. Tài khoản Cán bộ Đồn CA KCN Bắc Đồng Phú (xác thực 2FA OTP)

| Vai trò | Tên đăng nhập | Mật khẩu | Mã 2FA OTP | Phạm vi quyền |
| :--- | :--- | :--- | :--- | :--- |
| **Trưởng Đồn CA KCN** | `truongdon` | `DonKcn@2026` | `246810` | Toàn địa bàn KCN (Khu A + Khu B) + 70 DN + Nhật ký bảo mật & Chặn IP |
| **CSKV Khu A** | `cskv_khua` | `KhuA@2026` | `112233` | Phụ trách Khu A (49 DN TM-DV & Sản xuất) — chặn 403 nếu xem Khu B |
| **CSKV Khu B** | `cskv_khub` | `KhuB@2026` | `445566` | Phụ trách Khu B (21 DN FDI & sản xuất) — chặn 403 nếu xem Khu A |
