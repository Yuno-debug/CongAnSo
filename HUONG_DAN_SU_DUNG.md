# TÀI LIỆU HƯỚNG DẪN SỬ DỤNG
## HỆ THỐNG TRỢ LÝ ẢO "ĐỒN CÔNG AN KCN BẮC ĐỒNG PHÚ"

- **Đơn vị chủ quản:** Công an Thành phố Đồng Nai — Đồn Công an KCN Bắc Đồng Phú
- **Địa chỉ trụ sở:** Đường N4, KCN Bắc Đồng Phú, Khu phố Tân An, Phường Đồng Phú, Thành phố Đồng Nai
- **Đường dây nóng trực ban:** `02713.871.113`
- **Đường dẫn truy cập trực tuyến 24/7:** `https://donca-kcn-bacdongphu.onrender.com`
- **Nền tảng hỗ trợ:** iPhone (Safari Web App — Thêm vào Màn hình chính), Android (Trình duyệt Chrome / Tệp cài đặt `.apk`), Máy tính (Chrome / Edge / Safari).

---

## 1. GIỚI THIỆU TỔNG QUAN

Hệ thống **Trợ lý ảo Đồn Công an KCN Bắc Đồng Phú** được thiết kế tối giản, vận hành nhẹ nhàng trên điện thoại di động nhằm giải quyết hai nhóm nhiệm vụ trọng tâm tại địa bàn khu công nghiệp:

1. **Phục vụ Nhân dân, công nhân và doanh nghiệp (Không cần đăng nhập):**
   - Tra cứu nhanh thủ tục hành chính, quy định mới năm 2026 về tạm trú và lao động người nước ngoài (**Thông tư 87/2026/TT-BCA**, **Nghị định 393/2026/NĐ-CP**) bằng Trợ lý AI có trích dẫn căn cứ pháp lý.
   - Gửi tin báo An ninh trật tự (ANTT) nhanh chóng, có định vị GPS tự động, đính kèm ảnh hiện trường (tự động xóa thông tin thiết bị EXIF) và hỗ trợ **ẩn danh bảo mật**.
   - Tra cứu tiến độ giải quyết tin báo theo mã hồ sơ và gọi nhanh trực ban Đồn `02713.871.113`.
2. **Hỗ trợ nghiệp vụ Cán bộ Đồn Công an KCN (Đăng nhập bảo mật 2 lớp 2FA):**
   - Tiếp nhận, phân loại tin báo ANTT khẩn cấp, cảnh báo tin báo ngoài địa bàn / nghi phá hoại.
   - Quản lý **Sổ tay 70 doanh nghiệp KCN Bắc Đồng Phú** (phân tách Khu A TM-DV, Khu A Sản xuất CN, Khu B và doanh nghiệp FDI; mã hóa AES-256 thông tin liên hệ).
   - Tra cứu nhanh pháp luật, mức xử phạt vi phạm hành chính và quy trình tiếp nhận tố giác.
   - Quét mã QR thẻ CCCD gắn chip ngay trên điện thoại và xuất **Biên bản vi phạm hành chính (`.docx`)** đúng thể thức.
   - Theo dõi **Bản đồ Google Maps** (Đường phố / Vệ tinh), ghi **Sổ công tác điện tử** và kiểm soát **Nhật ký truy vết bảo mật**.

---

## 2. HƯỚNG DẪN CÀI ĐẶT TRÊN ĐIỆN THOẠI

### 2.1. Cài đặt trên iPhone (Không cần qua App Store)
1. Mở trình duyệt **Safari** trên iPhone và truy cập: `https://donca-kcn-bacdongphu.onrender.com`
2. Bấm vào biểu tượng **Chia sẻ** (hình ô vuông có mũi tên hướng lên ở thanh dưới cùng).
3. Kéo xuống chọn **Thêm vào MH chính (Add to Home Screen)**.
4. Kiểm tra tên hiển thị **CA KCN BĐP** cùng biểu tượng khiên sao vàng, sau đó bấm **Thêm (Add)**.
5. Từ lần sau, chỉ cần bấm trực tiếp vào biểu tượng **CA KCN BĐP** trên màn hình chính để sử dụng như ứng dụng gốc.

> **Lưu ý bật quyền GPS trên iPhone (để dùng chức năng Tự động định vị):**
> Vào **Cài đặt** → **Quyền riêng tư & Bảo mật** → **Dịch vụ định vị** → **Trang web Safari** → chọn **Khi dùng ứng dụng**.

### 2.2. Cài đặt trên điện thoại Android
- **Cách 1 (Nhanh nhất qua trình duyệt Chrome):** Mở `https://donca-kcn-bacdongphu.onrender.com` trên **Chrome** → bấm dấu **3 chấm** góc trên bên phải → chọn **Thêm vào màn hình chính** (hoặc **Cài đặt ứng dụng**).
- **Cách 2 (Cài đặt trực tiếp bằng tệp `.apk`):** Tải tệp `.apk` do đơn vị cung cấp → bấm mở tệp → chọn **Cho phép cài đặt từ nguồn này** → bấm **Cài đặt**.

---

## 3. HƯỚNG DẪN CHO NHÂN DÂN, CÔNG NHÂN & DOANH NGHIỆP

Người dân sử dụng toàn bộ các tiện ích dưới đây **không cần đăng ký tài khoản hay đăng nhập**.

### 3.1. Màn hình Trang chủ
Ngay khi mở ứng dụng, màn hình chính cung cấp đầy đủ các thao tác một chạm:
- Bấm vào **địa chỉ trụ sở Đồn** trên đầu trang để mở chỉ đường **Google Maps** tới Đồn CA KCN Bắc Đồng Phú.
- Bấm **Hỏi thủ tục ngay** hoặc **Hỏi đáp thủ tục** để mở Trợ lý AI.
- Bấm **Báo tin ANTT** hoặc **Gửi tin báo ANTT** để phản ánh vụ việc.
- Bấm **Tra cứu tiến độ** để xem tình trạng xử lý tin báo đã gửi.
- Bấm **Gọi trực ban gấp** để gọi ngay đường dây nóng `02713.871.113`.

### 3.2. Hỏi đáp thủ tục hành chính bằng Trợ lý AI
1. Chọn **Hỏi đáp thủ tục** trên trang chủ.
2. Chọn nhanh một câu hỏi gợi ý sẵn (ví dụ: *Khai báo tạm trú cho người nước ngoài theo Thông tư 87/2026*, *Quy định giấy phép lao động theo Nghị định 393/2026*, *Đăng ký tạm trú cho công nhân ở trọ*, *Xin Giấy xác nhận cư trú CT07*...) hoặc gõ trực tiếp câu hỏi vào ô phía dưới (có thể bấm biểu tượng micro trên bàn phím điện thoại để nói tiếng Việt).
3. Bấm nút **Gửi**. Trợ lý AI sẽ trả lời rõ ràng kèm:
   - Hướng dẫn từng bước thực hiện.
   - Danh mục hồ sơ, giấy tờ cần chuẩn bị.
   - Căn cứ pháp lý trích dẫn (Thông tư, Nghị định, Luật hiện hành), lệ phí và thời hạn giải quyết.

### 3.3. Gửi tin báo An ninh trật tự (ANTT)
1. Chọn **Gửi tin báo ANTT**.
2. Chọn **Loại sự việc** (*Gây rối & Đánh nhau*, *Lưu trú & Nhà trọ*, *Lừa đảo & Trộm cắp*, *Phản ánh khác*) và **Khu vực xảy ra** (*Khu A* hoặc *Khu B - KCN Bắc Đồng Phú*).
3. Bấm **Tự động định vị** để lấy vị trí GPS hiện tại (hệ thống tự đọc tên đường, tự xác định khu vực gần nhất và cho phép bấm **Xem Google Maps**). Bạn cũng có thể nhập thêm **Địa chỉ / Điểm mốc cụ thể** (ví dụ: *Cổng công ty X, Lô A3, Đường N4*).
4. *(Tùy chọn)* Bấm **Đính kèm ảnh** để gửi ảnh hiện trường. Hệ thống tự động loại bỏ siêu dữ liệu EXIF (tên máy, thông số thiết bị) nhằm đảm bảo an toàn cho người cung cấp tin.
5. Nhập **Tiêu đề sự việc** và **Nội dung chi tiết**.
6. Chọn chế độ bảo mật danh tính:
   - **Gửi tin báo ẩn danh (mặc định BẬT):** Không thu thập họ tên và số điện thoại người báo tin.
   - Tắt công tắc nếu muốn cung cấp họ tên và số điện thoại để cán bộ liên hệ xác minh trực tiếp.
7. Bấm **Gửi tin báo đến Đồn CA KCN** và lưu lại **Mã tra cứu** (dạng `TB-2026-xxxx`) hiện trên màn hình.

### 3.4. Tra cứu tiến độ xử lý tin báo
1. Chọn **Tra cứu tiến độ** trên trang chủ.
2. Nhập mã tin báo (ví dụ: `TB-2026-0001`) rồi bấm **Tra cứu**.
3. Xem trạng thái xử lý theo 3 giai đoạn (*Đã tiếp nhận → Đang xác minh → Đã xử lý*) và nội dung phản hồi từ cán bộ phụ trách.

---

## 4. HƯỚNG DẪN CỔNG NGHIỆP VỤ DÀNH CHO CÁN BỘ

### 4.1. Đăng nhập bảo mật 2 lớp (2FA) & Phân quyền
Từ trang chủ, kéo xuống mục **Dành cho cán bộ Đồn Công an KCN** → bấm **Đăng nhập Cổng nghiệp vụ**. Nhập đầy đủ **Tên đăng nhập**, **Mật khẩu** và **Mã xác thực OTP** (6 chữ số).

| Vai trò | Tên đăng nhập (mẫu thử nghiệm) | Mật khẩu mẫu | Mã OTP mẫu | Phạm vi phân quyền |
| :--- | :--- | :--- | :--- | :--- |
| **Trưởng Đồn CA KCN** | `truongdon` | `DonKcn@2026` | `246810` | Toàn địa bàn KCN (Khu A & B), nạp Excel 70 DN, chặn IP tin giả, xem Nhật ký bảo mật |
| **Cán bộ CSKV Khu A** | `cskv_khua` | `KhuA@2026` | `112233` | Quản lý tin báo và sổ công tác Khu A; tra cứu doanh nghiệp, pháp luật, lập biên bản |
| **Cán bộ CSKV Khu B** | `cskv_khub` | `KhuB@2026` | `445566` | Quản lý tin báo và sổ công tác Khu B; tra cứu doanh nghiệp, pháp luật, lập biên bản |

> **Khuyến nghị bảo mật:** Trước khi đưa vào vận hành chính thức, Trưởng Đồn yêu cầu bộ phận kỹ thuật thay đổi mật khẩu mặc định và kích hoạt mã OTP riêng cho từng cán bộ. Phiên đăng nhập tự động hết hạn sau **8 giờ** (1 ca trực).

### 4.2. Tab "Tin báo" — Tiếp nhận và xử lý tin báo ANTT
- **Thống kê nhanh đầu trang:** Số tin *Cần xử lý*, *Khẩn cấp*, *Ngoài xã / Nghi giả*.
- **Bộ lọc nhanh:** *Tất cả*, *Khẩn cấp*, *Chưa xong*, *Ngoài xã / Nghi giả*.
- **Khi bấm vào một tin báo:**
  - Xem điểm tin cậy nguồn tin, nhãn địa lý (*Trong địa bàn* / *Ngoài địa bàn cách X km*), ảnh hiện trường đã xóa EXIF và gợi ý quy trình xử lý ban đầu.
  - Bấm **Chỉ đường Google Maps** để dẫn đường ngay tới tọa độ vụ việc.
  - Với tin không ẩn danh: Số điện thoại mặc định được che (`****`). Bấm **Xem SĐT đầy đủ** để giải mã (hệ thống tự động ghi nhận vào Nhật ký bảo mật).
  - Nhập ghi chú xác minh và bấm **Đang xác minh** hoặc **Hoàn tất xử lý**.
  - **Riêng Trưởng Đồn:** Bấm **Đánh dấu tin giả & Chặn IP** nếu xác minh là nguồn tin cố ý phá hoại (lưu chứng cứ theo Khoản 3 Điều 7 Nghị định 144/2021/NĐ-CP).

### 4.3. Tab "DN KCN" — Sổ tay 70 Doanh nghiệp KCN Bắc Đồng Phú
- Hiển thị nhanh các chỉ số: **Tổng DN (70)**, **FDI Nước ngoài**, **Đang hoạt động**.
- **Tìm kiếm & lọc:** Gõ tên công ty, số lô đất (VD: `Lô H10`, `Lô B9`), hoặc quốc tịch đầu tư (`Trung Quốc`, `Đài Loan`, `Hàn Quốc`...); lọc theo phân khu (*Khu A TM-DV*, *Khu A SX*, *Khu B*) hoặc bật nút **Chỉ DN FDI**.
- **Thao tác trên từng thẻ doanh nghiệp:**
  - Bấm **Xem liên hệ**: Giải mã số điện thoại phụ trách doanh nghiệp (được mã hóa AES-256 trong cơ sở dữ liệu và ghi vết Audit Log).
  - Bấm **Mở Google Maps**: Định vị và chỉ đường đến vị trí doanh nghiệp trong KCN.
  - Bấm **Lập phiếu kiểm tra**: Tự động điền sẵn mẫu kiểm tra tạm trú người nước ngoài (Thông tư 87/2026/TT-BCA) & ANTT cho doanh nghiệp đó sang mục *Sổ công tác*.
- **Cập nhật danh sách từ Excel (Chỉ dành cho Trưởng Đồn):** Bấm nút **Nạp Excel (.xls)** ở góc trên bên phải → chọn tệp Excel danh sách công ty mới nhất để đồng bộ và mã hóa tự động lên hệ thống.

### 4.4. Tab "Luật" — Tra cứu quy trình và căn cứ pháp lý
- Chọn các chuyên đề nghiệp vụ nổi bật (*Thông tư 87/2026/TT-BCA*, *Nghị định 393/2026/NĐ-CP*, *Nghị định 144/2021/NĐ-CP*, *Trình tự tiếp nhận tố giác tin báo tội phạm*) hoặc nhập tình huống cụ thể để AI tổng hợp điều khoản áp dụng và khung xử phạt.

### 4.5. Tab "Biên bản" — Quét CCCD & Xuất Biên bản Word (`.docx`)
1. Chọn **Loại biên bản** (*Biên bản vi phạm hành chính* hoặc *Biên bản ghi nhận vụ việc*).
2. Bấm **Quét mã QR thẻ CCCD**: Đưa camera vào mã QR góc phải thẻ CCCD gắn chip (hoặc chụp ảnh rõ nét mã QR). Dữ liệu được giải mã **trực tiếp trên điện thoại**, tự điền *Họ tên, Số CCCD, Ngày sinh, Giới tính, Địa chỉ thường trú*.
3. Chọn nhanh **Lý do xử lý / Hành vi vi phạm** — hệ thống tự động điền và cập nhật trực tiếp vào ô **Tóm tắt diễn biến vụ việc**.
4. Bấm **Phân tích nội dung và áp điều khoản**:
   - Trước khi gửi cho AI, hệ thống tự động **ẩn danh dữ liệu cá nhân** thành mã giả `[HOTEN_1]`, `[CCCD_1]`, `[SDT_1]`.
   - Sau khi AI trả về căn cứ pháp lý và mức phạt dự kiến, hệ thống tự ghép lại thông tin thật ngay tại máy chủ đơn vị.
5. Kiểm tra, bổ sung thông tin các trường (bắt buộc đầy đủ Họ tên người liên quan và Lý do xử lý) rồi bấm **Xuất file Word (.docx)** để tải biên bản hoàn chỉnh về điện thoại/máy tính và in ký.

### 4.6. Tab "Địa bàn" — Gồm 3 mục con chuyên biệt
1. **Bản đồ:** Bản đồ Google Maps nhúng trực tiếp khu vực KCN Bắc Đồng Phú (có nút chuyển đổi chế độ **Bản đồ đường** và **Vệ tinh**), hiển thị trạng thái điểm nóng Khu A / Khu B và nút mở chỉ đường Google Maps.
2. **Sổ công tác:** Chọn loại hoạt động (*Kiểm tra cư trú*, *Tuần tra ANTT*, *Làm việc doanh nghiệp*), chọn khu vực, bấm **Gắn vị trí hiện tại** để lưu tọa độ GPS, nhập ngày nhắc lịch kiểm tra lại và bấm **Lưu ghi nhận**.
3. **Bảo mật & Log (Chỉ dành cho Trưởng Đồn):**
   - Xem **Nhật ký truy vết bảo mật** (chỉ thêm mới, không cho phép sửa/xóa): ghi lại chi tiết thời gian, tài khoản, địa chỉ IP của các hành động đăng nhập, giải mã SĐT, nạp Excel, đánh dấu tin giả.
   - Xem danh sách **IP bị tạm khóa** do phá hoại và bấm **Gỡ khóa** khi cần thiết.

---

## 5. CƠ CHẾ AN TOÀN THÔNG TIN & BẢO MẬT

| Lớp bảo mật | Cơ chế triển khai thực tế trong hệ thống |
| :--- | :--- |
| **1. Xác thực & Phân quyền** | Đăng nhập 2 lớp (Mật khẩu băm BCrypt + OTP 2FA), mã phiên JWT tự hết hạn sau 8 giờ; tách biệt chặt dữ liệu giữa Khu A, Khu B và Trưởng Đồn. |
| **2. Mã hóa dữ liệu lưu trữ** | Toàn bộ số điện thoại liên hệ của 70 doanh nghiệp và công dân (nếu có) được mã hóa **AES-256-GCM** trước khi ghi vào PostgreSQL; giao diện che mặc định `****`. |
| **3. Bảo vệ dữ liệu khi dùng AI** | Bộ lọc **PII Masking** tự động thay thế Họ tên, Số CCCD, Số điện thoại bằng ký hiệu ẩn danh trước khi gửi tới mô hình AI; không gửi dữ liệu cá nhân thật ra ngoài. |
| **4. Bảo vệ người tố giác** | Hỗ trợ chế độ ẩn danh hoàn toàn; tự động **xóa sạch siêu dữ liệu EXIF** (tọa độ gốc, model điện thoại) trên mọi ảnh hiện trường tải lên. |
| **5. Chống phá hoại & Tin giả** | Kiểm tra địa lý (Geofencing) phát hiện tin báo từ ngoài tỉnh/ngoài địa bàn KCN, chấm điểm tin cậy tự động, giới hạn tần suất gửi tin (Rate Limit) và khóa IP nguồn phá hoại. |
| **6. Truy vết minh bạch** | Mọi thao tác nhạy cảm (xem SĐT, nạp Excel, xuất biên bản, chặn IP) đều lưu vĩnh viễn vào **Nhật ký truy vết bảo mật (Audit Log)** phục vụ hậu kiểm. |

---

## 6. XỬ LÝ MỘT SỐ TÌNH HUỐNG THƯỜNG GẶP

- **Bấm "Tự động định vị" trên iPhone báo chưa có quyền vị trí:** Kiểm tra lại đã mở đúng đường dẫn bắt đầu bằng `https://`, sau đó vào *Cài đặt iPhone → Quyền riêng tư & Bảo mật → Dịch vụ định vị → Trang web Safari → chọn "Khi dùng ứng dụng"*, rồi tải lại trang.
- **Quét mã QR thẻ CCCD chậm:** Đưa thẻ CCCD ra nơi đủ sáng, tránh ánh đèn phản chiếu chói trực tiếp lên góc mã QR, giữ điện thoại cách thẻ khoảng 10–15 cm cho đến khi hình sắc nét.
- **Cập nhật phiên bản mới trên iPhone:** Nếu Đồn vừa cập nhật tính năng mới, chỉ cần đóng hoàn toàn ứng dụng (vuốt lên từ thanh đa nhiệm) rồi mở lại để nạp giao diện mới nhất.
- **Cần hỗ trợ kỹ thuật:** Liên hệ bộ phận quản trị hệ thống Đồn Công an KCN Bắc Đồng Phú hoặc kiểm tra tài liệu kỹ thuật trong kho mã nguồn dự án.
