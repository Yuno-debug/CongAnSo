package vn.congan.xaso.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import vn.congan.xaso.entity.*;
import vn.congan.xaso.repository.*;

import java.time.LocalDate;
import java.util.List;

/**
 * Khoi tao du lieu mau (100% du lieu cong dan gia lap + van ban phap luat cong khai that)
 * de chay demo va kiem thu ngay.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final AreaRepository areaRepository;
    private final OfficerUserRepository officerUserRepository;
    private final LegalChunkRepository legalChunkRepository;
    private final CitizenReportRepository reportRepository;
    private final FieldLogRepository fieldLogRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(AreaRepository areaRepository,
                           OfficerUserRepository officerUserRepository,
                           LegalChunkRepository legalChunkRepository,
                           CitizenReportRepository reportRepository,
                           FieldLogRepository fieldLogRepository,
                           PasswordEncoder passwordEncoder) {
        this.areaRepository = areaRepository;
        this.officerUserRepository = officerUserRepository;
        this.legalChunkRepository = legalChunkRepository;
        this.reportRepository = reportRepository;
        this.fieldLogRepository = fieldLogRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedAreasAndOfficers();
        seedLegalKnowledgeBase();
        seedDemoReportsAndLogs();
    }

    private void seedAreasAndOfficers() {
        if (areaRepository.count() > 0) return;

        Area kp1 = areaRepository.save(new Area("KP1", "Khu phố 1 - Trung tâm chợ xã", 10.7769, 106.7009));
        Area kp2 = areaRepository.save(new Area("KP2", "Khu phố 2 - Khu nhà trọ công nhân", 10.7815, 106.7062));
        Area ap3 = areaRepository.save(new Area("AP3", "Ấp 3 - Tuyến đường liên xã", 10.7720, 106.6945));

        OfficerUser commander = new OfficerUser();
        commander.setUsername("chihuy");
        commander.setPasswordHash(passwordEncoder.encode("Demo@123456"));
        commander.setFullName("Nguyễn Minh Quân");
        commander.setRankTitle("Trung tá - Trưởng Công an xã");
        commander.setRole(OfficerUser.Role.CHI_HUY);
        commander.setAssignedArea(null);
        commander.setDemoOtpCode("123456");
        officerUserRepository.save(commander);

        OfficerUser cskv1 = new OfficerUser();
        cskv1.setUsername("cskv1");
        cskv1.setPasswordHash(passwordEncoder.encode("Demo@123456"));
        cskv1.setFullName("Trần Quốc Bảo");
        cskv1.setRankTitle("Đại úy - CSKV Khu phố 1");
        cskv1.setRole(OfficerUser.Role.CSKV);
        cskv1.setAssignedArea(kp1);
        cskv1.setDemoOtpCode("123456");
        officerUserRepository.save(cskv1);

        OfficerUser cskv2 = new OfficerUser();
        cskv2.setUsername("cskv2");
        cskv2.setPasswordHash(passwordEncoder.encode("Demo@123456"));
        cskv2.setFullName("Lê Hoàng Nam");
        cskv2.setRankTitle("Thượng úy - CSKV Khu phố 2");
        cskv2.setRole(OfficerUser.Role.CSKV);
        cskv2.setAssignedArea(kp2);
        cskv2.setDemoOtpCode("123456");
        officerUserRepository.save(cskv2);
    }

    private void seedLegalKnowledgeBase() {
        if (legalChunkRepository.count() > 0) return;

        List<LegalChunk> chunks = List.of(
                createChunk(
                        "Luật Cư trú 2020 & Thông tư 66/2023/TT-BCA",
                        "Thủ tục Đăng ký tạm trú tại Công an cấp xã",
                        "tthc",
                        LegalChunk.Audience.ALL,
                        "Công dân đến sinh sống tại chỗ ở hợp pháp ngoài phạm vi đơn vị hành chính cấp xã nơi đã đăng ký thường trú từ 30 ngày trở lên phải đăng ký tạm trú. Thời hạn tạm trú tối đa là 02 năm và có thể gia hạn nhiều lần. Có thể nộp trực tuyến qua Cổng Dịch vụ công Bộ Công an / VNeID hoặc trực tiếp tại Công an cấp xã.",
                        "Tờ khai thay đổi thông tin cư trú (Mẫu CT01)|Giấy tờ chứng minh chỗ ở hợp pháp (Hợp đồng thuê trọ, giấy xác nhận của chủ hộ)|CCCD gắn chip hoặc tài khoản VNeID mức 2|Ý kiến đồng ý của chủ hộ/chủ sở hữu chỗ ở hợp pháp",
                        "15.000đ (nộp trực tiếp) / 7.500đ (nộp trực tuyến qua DVC)",
                        "Trong 03 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ",
                        "tam tru, dang ky tam tru, o tro, ct01, giay to tam tru, thu tuc tam tru"
                ),
                createChunk(
                        "Luật Cư trú 2020 - Điều 30",
                        "Thủ tục Thông báo lưu trú (Chủ nhà trọ / Khách sạn / Hộ gia đình)",
                        "cu_tru",
                        LegalChunk.Audience.ALL,
                        "Khi có người đến lưu trú (dưới 30 ngày), thành viên hộ gia đình, người đại diện cơ sở kinh doanh lưu trú (nhà trọ, nhà nghỉ, khách sạn) có trách nhiệm thông báo lưu trú với Công an cấp xã trước 23 giờ của ngày bắt đầu lưu trú; trường hợp đến sau 23 giờ thì thông báo trước 08 giờ ngày hôm sau. Thực hiện nhanh nhất trên ứng dụng VNeID hoặc Cổng DVC.",
                        "Thông tin CCCD/Hộ chiếu của người đến lưu trú|Địa chỉ cơ sở lưu trú và thời gian dự kiến lưu trú|Thực hiện qua VNeID (mục Thông báo lưu trú) hoặc trực tiếp tại trực ban Công an xã",
                        "Miễn phí (0 đồng)",
                        "Tiếp nhận và cập nhật ngay lập tức",
                        "luu tru, thong bao luu tru, nha tro, khach o lai qua dem, khai bao luu tru"
                ),
                createChunk(
                        "Luật Cư trú 2020 - Điều 20, 21",
                        "Thủ tục Đăng ký thường trú tại Công an cấp xã",
                        "tthc",
                        LegalChunk.Audience.ALL,
                        "Công dân có chỗ ở hợp pháp thuộc quyền sở hữu của mình hoặc được chủ hộ đồng ý cho về ở cùng (vợ/chồng, cha/mẹ/con...) được đăng ký thường trú tại Công an cấp xã nơi có chỗ ở hợp pháp.",
                        "Tờ khai thay đổi thông tin cư trú (Mẫu CT01)|Giấy tờ chứng minh chỗ ở hợp pháp (Sổ đỏ/Hợp đồng mua bán công chứng)|Giấy tờ chứng minh quan hệ nhân thân (nếu nhập hộ khẩu theo thân nhân)|CCCD gắn chip",
                        "20.000đ (trực tiếp) / 10.000đ (trực tuyến)",
                        "Trong 07 ngày làm việc kể từ ngày nhận đủ hồ sơ hợp lệ",
                        "thuong tru, nhap khau, dang ky thuong tru, ho khau, so do"
                ),
                createChunk(
                        "Nghị định 144/2021/NĐ-CP",
                        "Điều 9 - Xử phạt vi phạm quy định về đăng ký và quản lý cư trú",
                        "vphc",
                        LegalChunk.Audience.OFFICER,
                        "Khoản 1 Điều 9: Phạt tiền từ 500.000 đồng đến 1.000.000 đồng đối với cá nhân không thực hiện đúng quy định về đăng ký thường trú, đăng ký tạm trú, xóa đăng ký thường trú/tạm trú, tách hộ hoặc không thực hiện thông báo lưu trú theo quy định.\nKhoản 2 Điều 9: Phạt tiền từ 1.000.000 đồng đến 2.000.000 đồng đối với hành vi tẩy xóa, sửa chữa giấy tờ cư trú; cho người khác đăng ký cư trú vào chỗ ở của mình để vụ lợi.\nThẩm quyền: Trưởng Công an xã có quyền phạt cảnh cáo, phạt tiền đến 2.500.000 đồng.",
                        "Bước 1: Kiểm tra thực tế, đối chiếu CCCD và cơ sở dữ liệu cư trú|Bước 2: Lập Biên bản kiểm tra cư trú / Biên bản VPHC theo Mẫu 01|Bước 3: Xác định đúng Khoản 1 hay Khoản 2 Điều 9 NĐ 144/2021|Bước 4: Trình Trưởng Công an xã ban hành Quyết định xử phạt và yêu cầu khắc phục",
                        "Khung phạt: 500.000đ - 1.000.000đ (Khoản 1)",
                        "Ra quyết định xử phạt trong 07 ngày làm việc",
                        "nghi dinh 144, dieu 9, phat tam tru, phat luu tru, xu phat cu tru, khong khai bao"
                ),
                createChunk(
                        "Bộ luật Tố tụng hình sự 2015 & TTLT 01/2017",
                        "Trình tự tiếp nhận, xử lý ban đầu tố giác, tin báo về tội phạm tại Công an cấp xã",
                        "to_giac",
                        LegalChunk.Audience.OFFICER,
                        "Khi tiếp nhận tố giác, tin báo về tội phạm (trực tiếp, qua điện thoại, hoặc qua ứng dụng số), Công an cấp xã phải thực hiện đầy đủ 4 bước:\n- Bước 1: Tiếp nhận ngay, lập Biên bản tiếp nhận nguồn tin về tội phạm, ghi rõ thời gian, địa điểm, người báo tin (giữ bí mật nếu yêu cầu ẩn danh), diễn biến sự việc.\n- Bước 2: Phân loại sơ bộ; trường hợp khẩn cấp/đang xảy ra phạm tội quả tang phải cử lực lượng xuống bảo vệ hiện trường, cấp cứu người bị hại, giữ người phạm tội quả tang.\n- Bước 3: Lấy lời khai ban đầu người báo tin, người làm chứng, thu giữ tạm thời vật chứng liên quan (lập biên bản niêm phong).\n- Bước 4: Chuyển toàn bộ hồ sơ, tài liệu ban đầu cho Cơ quan Cảnh sát điều tra có thẩm quyền trong thời hạn không quá 24 giờ (hoặc ngay lập tức với án nghiêm trọng).",
                        "Bước 1: Lập Biên bản tiếp nhận nguồn tin về tội phạm|Bước 2: Bảo vệ hiện trường & giữ bí mật người tố giác|Bước 3: Ghi lời khai ban đầu, bảo toàn chứng cứ/sao kê/camera|Bước 4: Chuyển Cơ quan CSĐT có thẩm quyền trong 24 giờ",
                        "Không thu phí",
                        "Chuyển Cơ quan CSĐT trong vòng 24 giờ",
                        "to giac, tin bao toi pham, trinh tu tiep nhan, ttlt 01, hien truong, lua dao, trom cap"
                ),
                createChunk(
                        "Nghị định 144/2021/NĐ-CP",
                        "Điều 7 - Quy trình xử lý ban đầu vụ việc gây rối trật tự công cộng, đánh nhau",
                        "vphc",
                        LegalChunk.Audience.OFFICER,
                        "Khi nhận tin báo gây rối trật tự công cộng, ẩu đả, gây tiếng ồn quá giờ quy định (22h-06h):\n- Bước 1: Tổ tuần tra/CSKV xuống hiện trường ngăn chặn ngay hành vi bạo lực, yêu cầu giải tán đám đông, hỗ trợ y tế nếu có người bị thương.\n- Bước 2: Mời các đối tượng liên quan và nhân chứng về trụ sở làm việc, trích xuất camera an ninh quanh khu vực.\n- Bước 3: Xác minh mức độ thương tích/thiệt hại: nếu chưa đến mức truy cứu hình sự thì lập Biên bản VPHC theo Điều 7 NĐ 144/2021 (phạt 300.000đ - 500.000đ hành vi gây mất trật tự; 5.000.000đ - 8.000.000đ hành vi cố ý gây thương tích chưa đến mức hình sự). Nếu có dấu hiệu tội phạm chuyển ngay Cơ quan CSĐT.",
                        "Bước 1: Ngăn chặn ngay xung đột, bảo vệ người bị hại & hiện trường|Bước 2: Thu thập hình ảnh camera & lời khai nhân chứng|Bước 3: Lập Biên bản vụ việc / Biên bản VPHC theo Điều 7 NĐ 144|Bước 4: Đánh giá dấu hiệu hình sự để chuyển CSĐT nếu cần",
                        "Khung phạt hành chính: 300.000đ - 8.000.000đ tùy mức độ",
                        "Xử lý ngay tại hiện trường",
                        "gay roi, danh nhau, au da, on ao, karaoke, dieu 7, trat tu cong cong, xu ly ban dau"
                ),
                createChunk(
                        "Thông tư 66/2023/TT-BCA",
                        "Thủ tục cấp Giấy xác nhận thông tin về cư trú (Mẫu CT07)",
                        "tthc",
                        LegalChunk.Audience.ALL,
                        "Công dân có thể yêu cầu cấp Giấy xác nhận thông tin về cư trú (Mẫu CT07) tại bất kỳ cơ quan đăng ký cư trú (Công an cấp xã) nào trên toàn quốc, không phụ thuộc nơi thường trú. Giấy CT07 có giá trị sử dụng 01 năm kể từ ngày cấp.",
                        "Tờ khai thay đổi thông tin cư trú (Mẫu CT01)|Xuất trình CCCD gắn chip hoặc tài khoản định danh điện tử VNeID|Có thể nộp online qua Cổng Dịch vụ công Bộ Công an",
                        "Miễn phí (0 đồng)",
                        "Trong 01 ngày làm việc (hoặc 03 ngày nếu cần xác minh)",
                        "ct07, xac nhan cu tru, giay xac nhan cu tru, xin giay cu tru"
                ),
                createChunk(
                        "Nghị định 69/2024/NĐ-CP",
                        "Thủ tục đăng ký, kích hoạt tài khoản định danh điện tử VNeID mức 2",
                        "vneid",
                        LegalChunk.Audience.ALL,
                        "Công dân đã có thẻ CCCD gắn chip/thẻ Căn cước đến trực tiếp Công an cấp xã bất kỳ để thu nhận hồ sơ cấp tài khoản định danh điện tử mức độ 2 (tích hợp BHYT, GPLX, đăng ký xe, thông báo lưu trú online).",
                        "Mang theo thẻ CCCD gắn chip/thẻ Căn cước bản gốc|Điện thoại thông minh có cài sẵn ứng dụng VNeID và SIM chính chủ|Cung cấp thêm thẻ BHYT, GPLX nếu muốn tích hợp ngay",
                        "Miễn phí (0 đồng)",
                        "Kết quả duyệt gửi qua SMS trong 01 - 03 ngày làm việc",
                        "vneid, dinh danh dien tu, muc 2, kich hoat vneid, tich hop gplx"
                )
        );
        legalChunkRepository.saveAll(chunks);
    }

    private void seedDemoReportsAndLogs() {
        if (reportRepository.count() > 0) return;

        Area kp1 = areaRepository.findByCode("KP1").orElseThrow();
        Area kp2 = areaRepository.findByCode("KP2").orElseThrow();
        Area ap3 = areaRepository.findByCode("AP3").orElseThrow();
        OfficerUser cskv1 = officerUserRepository.findByUsername("cskv1").orElseThrow();

        CitizenReport r1 = new CitizenReport();
        r1.setTrackingCode("TB-2026-0001");
        r1.setCategory("AN_NINH_TRAT_TU");
        r1.setTitle("Nhóm thanh niên tụ tập lớn tiếng, có dấu hiệu gây rối gần cổng chợ xã");
        r1.setDescription("Khoảng 21h30 có nhóm 5-6 thanh niên tụ tập cãi vã lớn tiếng gần ngã tư chợ Khu phố 1, bà con rất lo lắng.");
        r1.setAnonymous(true);
        r1.setArea(kp1);
        r1.setLatitude(10.7772);
        r1.setLongitude(106.7014);
        r1.setLocationAddress("Ngã tư cổng chợ Khu phố 1");
        r1.setGeoStatus(CitizenReport.GeoStatus.TRONG_DIA_BAN);
        r1.setDistanceKm(0.1);
        r1.setTrustScore(85);
        r1.setTrustReason("GPS nằm trong địa bàn xã");
        r1.setPriority(CitizenReport.Priority.KHAN_CAP);
        r1.setStatus(CitizenReport.Status.DANG_XAC_MINH);
        r1.setAiSummary("Cảnh báo khẩn cấp ANTT: tụ tập lớn tiếng, nguy cơ gây rối tại cổng chợ Khu phố 1.");
        r1.setAiSuggestedAction("Cử tổ tuần tra & CSKV Khu phố 1 kiểm tra ngay, ngăn chặn xung đột.");
        r1.setOfficerNote("CSKV Khu phố 1 đã xuống hiện trường nhắc nhở giải tán lúc 21h45.");
        reportRepository.save(r1);

        CitizenReport r2 = new CitizenReport();
        r2.setTrackingCode("TB-2026-0002");
        r2.setCategory("CU_TRU");
        r2.setTitle("Dãy trọ mới có nhiều người đến ở chưa thấy khai báo lưu trú");
        r2.setDescription("Khu nhà trọ hẻm 12 Khu phố 2 tuần này có thêm 4 người lạ mới chuyển tới sinh sống nhưng chủ trọ chưa khai báo.");
        r2.setAnonymous(false);
        r2.setReporterName("Nguyễn Thị Mai (Dữ liệu mẫu)");
        r2.setReporterPhone("0901000111");
        r2.setArea(kp2);
        r2.setLatitude(10.7820);
        r2.setLongitude(106.7058);
        r2.setPriority(CitizenReport.Priority.CAN_XU_LY);
        r2.setStatus(CitizenReport.Status.MOI_TIEP_NHAN);
        r2.setAiSummary("Phản ánh cư trú: 4 người mới đến ở trọ tại hẻm 12 Khu phố 2 chưa khai báo lưu trú.");
        r2.setAiSuggestedAction("Phân công CSKV Khu phố 2 kiểm tra cư trú và hướng dẫn chủ trọ khai báo trên VNeID.");
        reportRepository.save(r2);

        CitizenReport r3 = new CitizenReport();
        r3.setTrackingCode("TB-2026-0003");
        r3.setCategory("LUA_DAO");
        r3.setTitle("Có số điện thoại giả danh Công an gọi yêu cầu cài app VNeID giả");
        r3.setDescription("Sáng nay có người tự xưng cán bộ Công an gọi hướng dẫn bấm link lạ cập nhật CCCD cho người lớn tuổi ở Ấp 3.");
        r3.setAnonymous(true);
        r3.setArea(ap3);
        r3.setLatitude(10.7725);
        r3.setLongitude(106.6950);
        r3.setPriority(CitizenReport.Priority.CAN_XU_LY);
        r3.setStatus(CitizenReport.Status.MOI_TIEP_NHAN);
        r3.setAiSummary("Phản ánh thủ đoạn lừa đảo giả danh Công an yêu cầu cài app VNeID giả tại Ấp 3.");
        r3.setAiSuggestedAction("Phát cảnh báo tuyên truyền trên loa phát thanh xã & nhóm Zalo tổ dân phố.");
        reportRepository.save(r3);

        FieldLog log1 = new FieldLog();
        log1.setOfficer(cskv1);
        log1.setArea(kp1);
        log1.setLogType("KIEM_TRA_CU_TRU");
        log1.setTitle("Kiểm tra lưu trú định kỳ tổ dân phố số 3");
        log1.setNote("Đã kiểm tra 05 cơ sở nhà trọ, nhắc nhở 01 chủ trọ cập nhật thông báo lưu trú qua VNeID.");
        log1.setLatitude(10.7770);
        log1.setLongitude(106.7010);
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
