package vn.congan.xaso.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import vn.congan.xaso.entity.*;
import vn.congan.xaso.repository.*;
import vn.congan.xaso.service.EnterpriseExcelImporter;

import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;

/**
 * Khoi tao du lieu cho Don Cong an KCN Bac Dong Phu (Cong an Thanh pho Dong Nai):
 * - 3 phan khu dia ban KCN Bac Dong Phu (Khu A TM-DV, Khu A San xuat CN, Khu B)
 * - Kho phap luat cong khai + 2 chuyen de moi 2026 (TT 87/2026/TT-BCA & ND 393/2026/ND-CP)
 * - Nap 70 doanh nghiep tu file Excel cuc bo (ma hoa AES-256-GCM cot lien lac)
 * - Du lieu tin bao mau 100% gia lap.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final AreaRepository areaRepository;
    private final OfficerUserRepository officerUserRepository;
    private final LegalChunkRepository legalChunkRepository;
    private final CitizenReportRepository reportRepository;
    private final FieldLogRepository fieldLogRepository;
    private final EnterpriseRepository enterpriseRepository;
    private final EnterpriseExcelImporter enterpriseExcelImporter;
    private final PasswordEncoder passwordEncoder;
    private final String enterpriseXlsPath;

    public DataInitializer(AreaRepository areaRepository,
                           OfficerUserRepository officerUserRepository,
                           LegalChunkRepository legalChunkRepository,
                           CitizenReportRepository reportRepository,
                           FieldLogRepository fieldLogRepository,
                           EnterpriseRepository enterpriseRepository,
                           EnterpriseExcelImporter enterpriseExcelImporter,
                           PasswordEncoder passwordEncoder,
                           @Value("${app.unit.enterprise-xls-path:../docs/Danh sách công ty trong KCN Bắc Đồng Phú.xls}") String enterpriseXlsPath) {
        this.areaRepository = areaRepository;
        this.officerUserRepository = officerUserRepository;
        this.legalChunkRepository = legalChunkRepository;
        this.reportRepository = reportRepository;
        this.fieldLogRepository = fieldLogRepository;
        this.enterpriseRepository = enterpriseRepository;
        this.enterpriseExcelImporter = enterpriseExcelImporter;
        this.passwordEncoder = passwordEncoder;
        this.enterpriseXlsPath = enterpriseXlsPath;
    }

    @Override
    public void run(String... args) {
        seedAreasAndOfficers();
        seedLegalKnowledgeBase();
        seedEnterprises();
        seedDemoReportsAndLogs();
    }

    private void seedAreasAndOfficers() {
        if (areaRepository.count() > 0) return;

        Area khuA = areaRepository.save(new Area("KHU_A", "Khu A - KCN Bắc Đồng Phú", 11.47351, 106.88268));
        Area khuB = areaRepository.save(new Area("KHU_B", "Khu B - KCN Bắc Đồng Phú", 11.47620, 106.88840));

        // 1. Tai khoan Truong Don (toan dia ban KCN)
        OfficerUser commander = new OfficerUser();
        commander.setUsername("truongdon");
        commander.setPasswordHash(passwordEncoder.encode("DonKcn@2026"));
        commander.setFullName("Trưởng Đồn CA KCN");
        commander.setRankTitle("Chỉ huy Đồn CA KCN Bắc Đồng Phú");
        commander.setRole(OfficerUser.Role.CHI_HUY);
        commander.setAssignedArea(null);
        commander.setDemoOtpCode("246810");
        officerUserRepository.save(commander);

        // 2. Tai khoan CSKV Khu A (49 DN TM-DV & San xuat)
        OfficerUser cskvA = new OfficerUser();
        cskvA.setUsername("cskv_khua");
        cskvA.setPasswordHash(passwordEncoder.encode("KhuA@2026"));
        cskvA.setFullName("Cán bộ CSKV Khu A");
        cskvA.setRankTitle("CSKV Khu A");
        cskvA.setRole(OfficerUser.Role.CSKV);
        cskvA.setAssignedArea(khuA);
        cskvA.setDemoOtpCode("112233");
        officerUserRepository.save(cskvA);

        // 3. Tai khoan CSKV Khu B (21 DN FDI & san xuat)
        OfficerUser cskvB = new OfficerUser();
        cskvB.setUsername("cskv_khub");
        cskvB.setPasswordHash(passwordEncoder.encode("KhuB@2026"));
        cskvB.setFullName("Cán bộ CSKV Khu B");
        cskvB.setRankTitle("CSKV Khu B");
        cskvB.setRole(OfficerUser.Role.CSKV);
        cskvB.setAssignedArea(khuB);
        cskvB.setDemoOtpCode("445566");
        officerUserRepository.save(cskvB);
    }

    private void seedEnterprises() {
        if (enterpriseRepository.count() > 0) return;

        List<Enterprise> imported = enterpriseExcelImporter.importFromXls(Path.of(enterpriseXlsPath));
        if (!imported.isEmpty()) {
            enterpriseRepository.saveAll(imported);
            return;
        }

        // Du lieu du phong an toan (khong chua SDT that) neu chay o moi truong khong co thu muc docs/
        Enterprise e1 = new Enterprise();
        e1.setZoneCode("KHU_A_TMDV");
        e1.setZoneName("Khu A - Thương mại Dịch vụ");
        e1.setName("Công ty TNHH Xăng dầu Phú Lợi");
        e1.setIndustry("Kinh doanh xăng dầu");
        e1.setNationality("Việt Nam");
        e1.setFdi(false);
        e1.setLotLocation("Lô H10, KCN Bắc Đồng Phú");
        e1.setLeasedAreaSqm(4489.8);
        e1.setStatus(Enterprise.OperatingStatus.DANG_HOAT_DONG);
        e1.setContactInfo("Đại diện DN (Dữ liệu mẫu) - 0900.000.001");

        Enterprise e2 = new Enterprise();
        e2.setZoneCode("KHU_A_SX");
        e2.setZoneName("Khu A - Sản xuất Công nghiệp");
        e2.setName("Công ty TNHH Freewell - VietNam");
        e2.setIndustry("Sản xuất gia công giày da các loại");
        e2.setNationality("Đài Loan");
        e2.setFdi(true);
        e2.setLotLocation("Lô G1->G10, D1->D10, KCN Bắc Đồng Phú");
        e2.setLeasedAreaSqm(271416.0);
        e2.setStatus(Enterprise.OperatingStatus.DANG_HOAT_DONG);
        e2.setContactInfo("Đại diện nhân sự (Dữ liệu mẫu) - 0900.000.002");

        Enterprise e3 = new Enterprise();
        e3.setZoneCode("KHU_B");
        e3.setZoneName("Khu B - KCN Bắc Đồng Phú");
        e3.setName("Công ty TNHH Nội thất Fuqiang");
        e3.setIndustry("Thủ công mỹ nghệ, nội thất");
        e3.setNationality("Trung Quốc");
        e3.setFdi(true);
        e3.setLotLocation("Lô E1, E2 Khu B - KCN Bắc Đồng Phú");
        e3.setLeasedAreaSqm(10065.5);
        e3.setStatus(Enterprise.OperatingStatus.DANG_HOAT_DONG);
        e3.setContactInfo("Đại diện quản lý (Dữ liệu mẫu) - 0900.000.003");

        enterpriseRepository.saveAll(List.of(e1, e2, e3));
    }

    private void seedLegalKnowledgeBase() {
        if (legalChunkRepository.count() > 0) {
            // Tu dong dong bo dia danh hanh chinh moi (Thanh pho Dong Nai) cho DB da ton tai
            List<LegalChunk> existing = legalChunkRepository.findAll();
            boolean changed = false;
            for (LegalChunk c : existing) {
                if (c.getContent() != null && (c.getContent().contains("tỉnh Đồng Nai") || c.getContent().contains("Tỉnh Đồng Nai"))) {
                    c.setContent(c.getContent().replace("tỉnh Đồng Nai", "Thành phố Đồng Nai").replace("Tỉnh Đồng Nai", "Thành phố Đồng Nai"));
                    changed = true;
                }
                if (c.getFeeInfo() != null && (c.getFeeInfo().contains("tỉnh Đồng Nai") || c.getFeeInfo().contains("Tỉnh Đồng Nai"))) {
                    c.setFeeInfo(c.getFeeInfo().replace("tỉnh Đồng Nai", "Thành phố Đồng Nai").replace("Tỉnh Đồng Nai", "Thành phố Đồng Nai"));
                    changed = true;
                }
            }
            if (changed) legalChunkRepository.saveAll(existing);
            return;
        }

        List<LegalChunk> chunks = List.of(
                createChunk(
                        "Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài 2014 (sửa đổi 2019, 2023) & Thông tư 87/2026/TT-BCA",
                        "Điều 33, Điều 36 & Quy định khai báo tạm trú cho người nước ngoài tại Việt Nam (hiệu lực từ 24/07/2026)",
                        "nguoi_nuoc_ngoai",
                        LegalChunk.Audience.ALL,
                        "Theo Điều 33 Luật Nhập cảnh, xuất cảnh, quá cảnh, cư trú của người nước ngoài tại Việt Nam (sửa đổi, bổ sung 2019, 2023) và Thông tư 87/2026/TT-BCA (ban hành 09/06/2026, hiệu lực 24/07/2026):\n- Hình thức thực hiện: Cơ sở lưu trú (kể cả qua nền tảng số cung cấp dịch vụ lưu trú) khai báo qua môi trường điện tử (Cổng thông tin xuất nhập cảnh/ứng dụng trực tuyến) hoặc bằng Phiếu khai báo tạm trú nộp trực tiếp cho Công an xã, phường hoặc Đồn Công an (Đồn CA KCN Bắc Đồng Phú) nơi có cơ sở lưu trú.\n- Thời hạn khai báo: Khai báo trực tuyến thực hiện NGAY khi người nước ngoài đến đăng ký tạm trú; khai báo bằng phiếu giấy trong vòng 12 giờ kể từ khi đến (địa bàn vùng sâu, vùng xa là 24 giờ).\n- Trường hợp bắt buộc phải khai báo lại: Khi người nước ngoài thay đổi nơi tạm trú, tạm trú ngoài địa chỉ ghi trong thẻ thường trú, hoặc khi có thay đổi thông tin trong hộ chiếu.",
                        "Hộ chiếu bản gốc còn thời hạn và thị thực/thẻ tạm trú (theo Điều 36) của người nước ngoài|Thông tin cơ sở lưu trú/doanh nghiệp KCN bảo lãnh|Khai báo trực tuyến ngay trên Cổng thông tin XNC hoặc nộp Phiếu khai báo tạm trú tại Đồn CA KCN trong vòng 12 giờ|Bắt buộc khai báo lại khi đổi chỗ ở hoặc đổi thông tin hộ chiếu",
                        "Miễn phí (0 đồng)",
                        "Trực tuyến: Ngay khi đến | Phiếu giấy: Trong 12 giờ (24 giờ vùng sâu)",
                        "nguoi nuoc ngoai, tam tru nguoi nuoc ngoai, thong tu 87, 87/2026, khai bao tam tru nuoc ngoai, chuyen gia nuoc ngoai, ho chieu, dieu 33, dieu 36, the tam tru, xuat nhap canh"
                ),
                createChunk(
                        "Bộ luật Lao động 2019 (45/2019/QH14) & Nghị định 393/2026/NĐ-CP",
                        "Mục 3 Chương XI (Điều 151 - Điều 157) & Quy định chi tiết về người lao động nước ngoài làm việc tại Việt Nam (hiệu lực từ 05/12/2026)",
                        "lao_dong_nuoc_ngoai",
                        LegalChunk.Audience.ALL,
                        "Theo Mục 3 Chương XI (Điều 151 đến Điều 157) Bộ luật Lao động 2019 và Nghị định 393/2026/NĐ-CP (ban hành 20/10/2026, có hiệu lực từ 05/12/2026, thay thế Nghị định 219/2025/NĐ-CP):\n- Người lao động nước ngoài làm việc tại các doanh nghiệp trong KCN phải đủ 18 tuổi, có năng lực hành vi dân sự đầy đủ, có trình độ chuyên môn/kỹ thuật/tay nghề, đủ sức khỏe, không thuộc diện đang chấp hành hình phạt hoặc chưa xóa án tích, và phải có Giấy phép lao động do cơ quan nhà nước có thẩm quyền cấp (trừ các trường hợp được miễn giấy phép lao động theo Điều 154 Bộ luật Lao động 2019 và Nghị định 393/2026/NĐ-CP).\n- Doanh nghiệp sử dụng lao động nước ngoài tại KCN Bắc Đồng Phú phải giải trình nhu cầu sử dụng, nộp hồ sơ cấp/gia hạn giấy phép lao động đúng quy định và phối hợp Đồn CA KCN quản lý cư trú, ANTT.",
                        "Giấy phép lao động còn hiệu lực hoặc Giấy xác nhận không thuộc diện cấp giấy phép lao động (Điều 154 BLLĐ 2019)|Hộ chiếu còn thời hạn và hợp đồng lao động/quyết định bổ nhiệm|Giấy khám sức khỏe & lý lịch tư pháp theo Nghị định 393/2026/NĐ-CP|Khai báo tạm trú đầy đủ với Đồn CA KCN theo Thông tư 87/2026/TT-BCA",
                        "Theo quy định lệ phí cấp GPLĐ của HĐND Thành phố Đồng Nai",
                        "Theo thời hạn thẩm định tại Nghị định 393/2026/NĐ-CP",
                        "lao dong nuoc ngoai, giay phep lao dong, gpld, nghi dinh 393, 393/2026, 219/2025, bo luat lao dong 2019, dieu 151, dieu 154, dieu 157, mien giay phep lao dong, chuyen gia fdi"
                ),
                createChunk(
                        "Luật Cư trú 2020 & Thông tư 66/2023/TT-BCA",
                        "Thủ tục Đăng ký tạm trú tại Công an cấp xã / Đồn Công an",
                        "tthc",
                        LegalChunk.Audience.ALL,
                        "Công dân đến sinh sống tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên phải đăng ký tạm trú. Thời hạn tạm trú tối đa là 02 năm và có thể gia hạn nhiều lần. Có thể nộp trực tuyến qua Cổng Dịch vụ công Bộ Công an / VNeID hoặc trực tiếp tại cơ quan Công an.",
                        "Tờ khai thay đổi thông tin cư trú (Mẫu CT01)|Giấy tờ chứng minh chỗ ở hợp pháp (Hợp đồng thuê trọ, giấy xác nhận của chủ hộ)|CCCD gắn chip hoặc tài khoản VNeID mức 2|Ý kiến đồng ý của chủ hộ/chủ sở hữu chỗ ở hợp pháp",
                        "15.000đ (trực tiếp) / 7.500đ (trực tuyến qua DVC)",
                        "Trong 03 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ",
                        "tam tru, dang ky tam tru, o tro, ct01, giay to tam tru, thu tuc tam tru"
                ),
                createChunk(
                        "Luật Cư trú 2020 - Điều 30",
                        "Thủ tục Thông báo lưu trú (Chủ nhà trọ / Khách sạn / Cơ sở lưu trú KCN)",
                        "cu_tru",
                        LegalChunk.Audience.ALL,
                        "Khi có người đến lưu trú (dưới 30 ngày), thành viên hộ gia đình, người đại diện cơ sở kinh doanh lưu trú (nhà trọ công nhân, nhà nghỉ, khách sạn) có trách nhiệm thông báo lưu trú trước 23 giờ của ngày bắt đầu lưu trú; trường hợp đến sau 23 giờ thì thông báo trước 08 giờ ngày hôm sau. Thực hiện nhanh nhất trên ứng dụng VNeID hoặc Cổng DVC.",
                        "Thông tin CCCD/Hộ chiếu của người đến lưu trú|Địa chỉ cơ sở lưu trú và thời gian dự kiến lưu trú|Thực hiện qua VNeID (mục Thông báo lưu trú) hoặc trực tiếp tại Đồn CA KCN",
                        "Miễn phí (0 đồng)",
                        "Tiếp nhận và cập nhật ngay lập tức",
                        "luu tru, thong bao luu tru, nha tro, khach o lai qua dem, khai bao luu tru"
                ),
                createChunk(
                        "Nghị định 144/2021/NĐ-CP",
                        "Điều 9 - Xử phạt vi phạm quy định về đăng ký và quản lý cư trú",
                        "vphc",
                        LegalChunk.Audience.OFFICER,
                        "Khoản 1 Điều 9: Phạt tiền từ 500.000 đồng đến 1.000.000 đồng đối với cá nhân không thực hiện đúng quy định về đăng ký thường trú, đăng ký tạm trú hoặc không thực hiện thông báo lưu trú.\nKhoản 2 Điều 9: Phạt tiền từ 1.000.000 đồng đến 2.000.000 đồng đối với hành vi tẩy xóa, sửa chữa giấy tờ cư trú; cho người khác đăng ký cư trú vào chỗ ở của mình để vụ lợi.\nĐối với vi phạm khai báo tạm trú cho người nước ngoài xử phạt theo Điều 18 Nghị định 144/2021/NĐ-CP (cơ sở lưu trú không khai báo tạm trú cho người nước ngoài bị phạt từ 3.000.000đ đến 5.000.000đ đối với cá nhân, gấp đôi đối với tổ chức).",
                        "Bước 1: Kiểm tra thực tế, đối chiếu CCCD/Hộ chiếu và dữ liệu cư trú|Bước 2: Lập Biên bản kiểm tra cư trú / Biên bản VPHC|Bước 3: Áp đúng Điều 9 (công dân VN) hoặc Điều 18 (người nước ngoài) NĐ 144/2021|Bước 4: Trình Trưởng Đồn CA KCN ra Quyết định xử phạt theo thẩm quyền",
                        "500.000đ - 1.000.000đ (Đ9) | 3.000.000đ - 5.000.000đ (Đ18 người nước ngoài)",
                        "Ra quyết định xử phạt trong 07 ngày làm việc",
                        "nghi dinh 144, dieu 9, dieu 18, phat tam tru, phat luu tru, xu phat cu tru, khong khai bao, phat nguoi nuoc ngoai"
                ),
                createChunk(
                        "Bộ luật Tố tụng hình sự 2015 & TTLT 01/2017",
                        "Trình tự tiếp nhận, xử lý ban đầu tố giác, tin báo về tội phạm tại Đồn Công an / Công an cấp xã",
                        "to_giac",
                        LegalChunk.Audience.OFFICER,
                        "Khi tiếp nhận tố giác, tin báo về tội phạm (trực tiếp, qua đường dây nóng 02713.871.113, hoặc qua ứng dụng số), Đồn CA KCN thực hiện 4 bước:\n- Bước 1: Lập Biên bản tiếp nhận nguồn tin về tội phạm, bảo vệ bí mật người báo tin nếu yêu cầu ẩn danh.\n- Bước 2: Trường hợp khẩn cấp/quả tang cử ngay tổ tuần tra bảo vệ hiện trường, cấp cứu người bị hại, giữ người phạm tội quả tang.\n- Bước 3: Lấy lời khai ban đầu, trích xuất camera doanh nghiệp/KCN, thu giữ niêm phong vật chứng tạm thời.\n- Bước 4: Chuyển toàn bộ hồ sơ ban đầu cho Cơ quan CSĐT Công an Thành phố Đồng Nai trong thời hạn không quá 24 giờ.",
                        "Bước 1: Lập Biên bản tiếp nhận nguồn tin về tội phạm|Bước 2: Bảo vệ hiện trường & giữ bí mật người tố giác|Bước 3: Trích xuất camera KCN, bảo toàn chứng cứ/sao kê|Bước 4: Chuyển Cơ quan CSĐT có thẩm quyền trong 24 giờ",
                        "Không thu phí",
                        "Chuyển Cơ quan CSĐT trong vòng 24 giờ",
                        "to giac, tin bao toi pham, trinh tu tiep nhan, ttlt 01, hien truong, lua dao, trom cap"
                ),
                createChunk(
                        "Nghị định 144/2021/NĐ-CP",
                        "Điều 7 - Quy trình xử lý ban đầu vụ việc gây rối trật tự công cộng, đánh nhau trong KCN",
                        "vphc",
                        LegalChunk.Audience.OFFICER,
                        "Khi nhận tin báo gây rối trật tự công cộng, ẩu đả tại cổng nhà máy/khu nhà trọ công nhân:\n- Bước 1: Tổ tuần tra Đồn CA KCN phối hợp bảo vệ KCN ngăn chặn ngay xung đột, giải tán đám đông, hỗ trợ y tế.\n- Bước 2: Mời các đối tượng liên quan và nhân chứng về Đồn làm việc, trích xuất camera an ninh.\n- Bước 3: Nếu chưa đến mức truy cứu hình sự thì lập Biên bản VPHC theo Điều 7 NĐ 144/2021 (hành vi báo tin giả phạt 2.000.000đ - 3.000.000đ theo Khoản 3 Điều 7). Nếu có dấu hiệu tội phạm chuyển ngay Cơ quan CSĐT.",
                        "Bước 1: Ngăn chặn xung đột, phối hợp bảo vệ KCN bảo vệ hiện trường|Bước 2: Trích xuất camera & lấy lời khai nhân chứng|Bước 3: Lập Biên bản VPHC theo Điều 7 NĐ 144/2021|Bước 4: Chuyển Cơ quan CSĐT nếu có dấu hiệu hình sự",
                        "Khung phạt hành chính: 300.000đ - 8.000.000đ tùy mức độ",
                        "Xử lý ngay tại hiện trường",
                        "gay roi, danh nhau, au da, on ao, karaoke, dieu 7, trat tu cong cong, xu ly ban dau, bao tin gia"
                ),
                createChunk(
                        "Thông tư 66/2023/TT-BCA",
                        "Thủ tục cấp Giấy xác nhận thông tin về cư trú (Mẫu CT07)",
                        "tthc",
                        LegalChunk.Audience.ALL,
                        "Công dân có thể yêu cầu cấp Giấy xác nhận thông tin về cư trú (Mẫu CT07) tại bất kỳ cơ quan đăng ký cư trú nào trên toàn quốc, không phụ thuộc nơi thường trú. Giấy CT07 có giá trị sử dụng 01 năm kể từ ngày cấp.",
                        "Tờ khai thay đổi thông tin cư trú (Mẫu CT01)|Xuất trình CCCD gắn chip hoặc tài khoản VNeID|Có thể nộp online qua Cổng Dịch vụ công Bộ Công an",
                        "Miễn phí (0 đồng)",
                        "Trong 01 ngày làm việc (03 ngày nếu cần xác minh)",
                        "ct07, xac nhan cu tru, giay xac nhan cu tru, xin giay cu tru"
                ),
                createChunk(
                        "Nghị định 69/2024/NĐ-CP",
                        "Thủ tục đăng ký, kích hoạt tài khoản định danh điện tử VNeID mức 2",
                        "vneid",
                        LegalChunk.Audience.ALL,
                        "Công dân đã có thẻ CCCD gắn chip/thẻ Căn cước đến cơ quan Công an địa phương thu nhận hồ sơ cấp tài khoản định danh điện tử mức độ 2 (tích hợp BHYT, GPLX, đăng ký xe, thông báo lưu trú trực tuyến).",
                        "Mang theo thẻ CCCD gắn chip/thẻ Căn cước bản gốc|Điện thoại cài ứng dụng VNeID và SIM chính chủ|Mang thêm BHYT, GPLX nếu muốn tích hợp ngay",
                        "Miễn phí (0 đồng)",
                        "Kết quả duyệt gửi qua SMS trong 01 - 03 ngày làm việc",
                        "vneid, dinh danh dien tu, muc 2, kich hoat vneid, tich hop gplx"
                )
        );
        legalChunkRepository.saveAll(chunks);
    }

    private void seedDemoReportsAndLogs() {
        if (reportRepository.count() > 0) return;

        Area khuA = areaRepository.findByCode("KHU_A").orElseThrow();
        Area khuB = areaRepository.findByCode("KHU_B").orElseThrow();
        OfficerUser cskvA = officerUserRepository.findByUsername("cskv_khua").orElseThrow();

        CitizenReport r1 = new CitizenReport();
        r1.setTrackingCode("TB-2026-0001");
        r1.setCategory("AN_NINH_TRAT_TU");
        r1.setTitle("Nhóm thanh niên tụ tập lớn tiếng, có dấu hiệu gây rối giờ tan ca cổng Khu A");
        r1.setDescription("Khoảng 17h30 có nhóm thanh niên cãi vã lớn tiếng gần tuyến đường N4 Khu A KCN Bắc Đồng Phú, gây ùn tắc công nhân tan ca.");
        r1.setAnonymous(true);
        r1.setArea(khuA);
        r1.setLatitude(11.4698);
        r1.setLongitude(106.8938);
        r1.setLocationAddress("Đường N4, Khu A - KCN Bắc Đồng Phú");
        r1.setGeoStatus(CitizenReport.GeoStatus.TRONG_DIA_BAN);
        r1.setDistanceKm(0.1);
        r1.setTrustScore(85);
        r1.setTrustReason("GPS nằm trong địa bàn KCN Bắc Đồng Phú");
        r1.setPriority(CitizenReport.Priority.KHAN_CAP);
        r1.setStatus(CitizenReport.Status.DANG_XAC_MINH);
        r1.setAiSummary("Cảnh báo khẩn cấp ANTT: tụ tập gây rối giờ tan ca tại Đường N4 Khu A KCN Bắc Đồng Phú.");
        r1.setAiSuggestedAction("Cử tổ tuần tra Đồn CA KCN phối hợp bảo vệ KCN ngăn chặn xung đột và điều tiết giao thông.");
        r1.setOfficerNote("Tổ tuần tra Đồn CA KCN đã có mặt lúc 17h40 giải tán đám đông, đảm bảo an toàn.");
        reportRepository.save(r1);

        CitizenReport r2 = new CitizenReport();
        r2.setTrackingCode("TB-2026-0002");
        r2.setCategory("CU_TRU");
        r2.setTitle("Có chuyên gia nước ngoài mới đến lưu trú tại nhà trọ gần Khu B chưa rõ khai báo");
        r2.setDescription("Một cơ sở lưu trú gần Khu B KCN Bắc Đồng Phú mới đón 02 chuyên gia nước ngoài sang làm việc lắp đặt máy móc, đề nghị kiểm tra việc khai báo tạm trú theo Thông tư 87/2026.");
        r2.setAnonymous(false);
        r2.setReporterName("Nguyễn Thị Mai (Dữ liệu mẫu)");
        r2.setReporterPhone("0901000111");
        r2.setArea(khuB);
        r2.setLatitude(11.4755);
        r2.setLongitude(106.9012);
        r2.setLocationAddress("Khu vực Khu B, KCN Bắc Đồng Phú");
        r2.setGeoStatus(CitizenReport.GeoStatus.TRONG_DIA_BAN);
        r2.setDistanceKm(1.1);
        r2.setTrustScore(90);
        r2.setTrustReason("GPS nằm trong địa bàn KCN; có thông tin liên hệ xác thực");
        r2.setPriority(CitizenReport.Priority.CAN_XU_LY);
        r2.setStatus(CitizenReport.Status.MOI_TIEP_NHAN);
        r2.setAiSummary("Phản ánh cư trú người nước ngoài gần Khu B KCN Bắc Đồng Phú cần kiểm tra khai báo tạm trú theo TT 87/2026.");
        r2.setAiSuggestedAction("Phân công cán bộ kiểm tra việc khai báo tạm trú điện tử/phiếu giấy trong 12 giờ theo Thông tư 87/2026/TT-BCA.");
        reportRepository.save(r2);

        CitizenReport r3 = new CitizenReport();
        r3.setTrackingCode("TB-2026-0003");
        r3.setCategory("LUA_DAO");
        r3.setTitle("Đối tượng giả danh Công an gọi điện yêu cầu công nhân cài app VNeID giả");
        r3.setDescription("Nhiều công nhân làm việc tại Khu A nhận được cuộc gọi mạo danh cán bộ Công an yêu cầu bấm link lạ cập nhật định danh.");
        r3.setAnonymous(true);
        r3.setArea(khuA);
        r3.setLatitude(11.4712);
        r3.setLongitude(106.8962);
        r3.setLocationAddress("Khu A - KCN Bắc Đồng Phú");
        r3.setGeoStatus(CitizenReport.GeoStatus.TRONG_DIA_BAN);
        r3.setDistanceKm(0.4);
        r3.setTrustScore(80);
        r3.setTrustReason("GPS nằm trong địa bàn KCN");
        r3.setPriority(CitizenReport.Priority.CAN_XU_LY);
        r3.setStatus(CitizenReport.Status.MOI_TIEP_NHAN);
        r3.setAiSummary("Phản ánh thủ đoạn giả danh Công an lừa đảo công nhân cài ứng dụng giả tại Khu A KCN.");
        r3.setAiSuggestedAction("Phát cảnh báo phòng chống lừa đảo tới Ban quản lý KCN và bộ phận nhân sự các doanh nghiệp.");
        reportRepository.save(r3);

        FieldLog log1 = new FieldLog();
        log1.setOfficer(cskvA);
        log1.setArea(khuA);
        log1.setLogType("KIEM_TRA_CU_TRU");
        log1.setTitle("Kiểm tra khai báo tạm trú người nước ngoài & lưu trú Khu A");
        log1.setNote("Đã kiểm tra 04 cơ sở lưu trú và hướng dẫn bộ phận nhân sự doanh nghiệp FDI thực hiện khai báo trực tuyến theo Thông tư 87/2026/TT-BCA.");
        log1.setLatitude(11.4695);
        log1.setLongitude(106.8935);
        log1.setReminderDate(LocalDate.now().plusDays(3));
        fieldLogRepository.save(log1);
    }

    private LegalChunk createChunk(String doc, String article, String topic, LegalChunk.Audience audience,
                                   String content, String checklist, String fee, String time, String keywords) {
        LegalChunk c = new LegalChunk();
        c.setDocumentName(doc);
        c.setArticleRef(article);
        c.setTopic(topic);
        c.setAudience(audience);
        c.setContent(content);
        c.setChecklistItems(checklist);
        c.setFeeInfo(fee);
        c.setProcessingTime(time);
        c.setKeywords(keywords);
        return c;
    }
}
