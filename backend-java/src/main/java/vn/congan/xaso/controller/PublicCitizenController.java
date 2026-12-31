package vn.congan.xaso.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.congan.xaso.entity.Area;
import vn.congan.xaso.entity.CitizenReport;
import vn.congan.xaso.repository.AreaRepository;
import vn.congan.xaso.repository.CitizenReportRepository;
import vn.congan.xaso.security.RateLimitFilter;
import vn.congan.xaso.service.*;

import java.io.IOException;
import java.time.Year;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicCitizenController {

    private final AreaRepository areaRepository;
    private final CitizenReportRepository reportRepository;
    private final LegalRagService legalRagService;
    private final ReportTriageService triageService;
    private final ImageSanitizerService imageSanitizerService;
    private final AlertBroadcaster alertBroadcaster;
    private final AntiSabotageService antiSabotageService;
    private final AuditLogService auditLogService;
    private final LlmClient llmClient;
    private final String provinceName;
    private final String unitName;
    private final String unitAddress;
    private final String hotline;

    public PublicCitizenController(AreaRepository areaRepository,
                                   CitizenReportRepository reportRepository,
                                   LegalRagService legalRagService,
                                   ReportTriageService triageService,
                                   ImageSanitizerService imageSanitizerService,
                                   AlertBroadcaster alertBroadcaster,
                                   AntiSabotageService antiSabotageService,
                                   AuditLogService auditLogService,
                                   LlmClient llmClient,
                                   @Value("${app.unit.province-name:CÔNG AN THÀNH PHỐ ĐỒNG NAI}") String provinceName,
                                   @Value("${app.unit.name:ĐỒN CA KCN BẮC ĐỒNG PHÚ}") String unitName,
                                   @Value("${app.unit.address:Đường N4, KCN Bắc Đồng Phú, Khu phố Tân An, Phường Đồng Phú, Thành phố Đồng Nai}") String unitAddress,
                                   @Value("${app.unit.hotline:02713.871.113}") String hotline) {
        this.areaRepository = areaRepository;
        this.reportRepository = reportRepository;
        this.legalRagService = legalRagService;
        this.triageService = triageService;
        this.imageSanitizerService = imageSanitizerService;
        this.alertBroadcaster = alertBroadcaster;
        this.antiSabotageService = antiSabotageService;
        this.auditLogService = auditLogService;
        this.llmClient = llmClient;
        this.provinceName = provinceName;
        this.unitName = unitName;
        this.unitAddress = unitAddress;
        this.hotline = hotline;
    }

    @GetMapping("/health-info")
    public Map<String, Object> healthInfo() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("status", "UP");
        info.put("service", "Trợ lý ảo Đồn CA KCN Bắc Đồng Phú");
        info.put("provinceName", provinceName);
        info.put("unitName", unitName);
        info.put("unitAddress", unitAddress);
        info.put("hotline", hotline);
        info.put("aiMode", llmClient.getActiveMode());
        info.put("aiModel", llmClient.getActiveModelLabel());
        info.put("piiProtection", "AES-256-GCM + PII Masking + EXIF Strip + Geofencing");
        return info;
    }

    @GetMapping("/areas")
    public List<Area> getAreas() {
        return areaRepository.findAll();
    }

    @GetMapping("/areas/nearest")
    public ResponseEntity<?> findNearestArea(@RequestParam double lat, @RequestParam double lng) {
        List<Area> areas = areaRepository.findAll();
        if (areas.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        AntiSabotageService.AreaMatch match = antiSabotageService.findNearestArea(lat, lng, areas);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("area", match.area());
        body.put("areaDistanceKm", match.areaDistanceKm());
        body.put("geoStatus", match.communeGeoStatus().name());
        body.put("communeDistanceKm", match.communeDistanceKm());
        return ResponseEntity.ok(body);
    }

    @GetMapping("/quick-questions")
    public List<String> quickQuestions() {
        return List.of(
                "Khai báo tạm trú cho người nước ngoài theo Thông tư 87/2026 trong bao lâu?",
                "Quy định giấy phép lao động cho người nước ngoài theo Nghị định 393/2026?",
                "Đăng ký tạm trú cho công nhân ở trọ cần những giấy tờ gì?",
                "Chủ nhà trọ thông báo lưu trú cho khách như thế nào?",
                "Xin Giấy xác nhận thông tin cư trú CT07 mất bao lâu?"
        );
    }

    @PostMapping("/assistant/ask")
    public LegalRagService.RagAnswer askAssistant(@Valid @RequestBody AskRequest req, HttpServletRequest httpReq) {
        if (antiSabotageService.isPromptInjection(req.question())) {
            auditLogService.record("citizen", "PUBLIC", "PROMPT_INJECTION_BLOCKED", "assistant",
                    "Chặn truy vấn có dấu hiệu tấn công Prompt Injection", httpReq);
            return new LegalRagService.RagAnswer(
                    "Yêu cầu này nằm ngoài phạm vi hỗ trợ thủ tục hành chính và pháp luật của Công an cấp xã.",
                    List.of(),
                    List.of(),
                    null,
                    null,
                    "Đã kích hoạt lớp bảo vệ chống thao túng AI.",
                    llmClient.getActiveModelLabel(),
                    null
            );
        }
        return legalRagService.ask(req.question(), false);
    }

    @PostMapping(value = "/reports", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> submitReportJson(@Valid @RequestBody ReportSubmitRequest req, HttpServletRequest httpReq) {
        return ResponseEntity.ok(createAndTriageReport(req, null, httpReq));
    }

    @PostMapping(value = "/reports/with-photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> submitReportMultipart(
            @RequestParam("category") String category,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("areaId") Long areaId,
            @RequestParam(value = "anonymous", defaultValue = "true") boolean anonymous,
            @RequestParam(value = "reporterName", required = false) String reporterName,
            @RequestParam(value = "reporterPhone", required = false) String reporterPhone,
            @RequestParam(value = "latitude", required = false) Double latitude,
            @RequestParam(value = "longitude", required = false) Double longitude,
            @RequestParam(value = "locationAddress", required = false) String locationAddress,
            @RequestParam(value = "website", required = false) String honeypot,
            @RequestPart(value = "photo", required = false) MultipartFile photo,
            HttpServletRequest httpReq
    ) throws IOException {
        String sanitizedImage = imageSanitizerService.saveSanitizedImage(photo);
        ReportSubmitRequest req = new ReportSubmitRequest(
                category, title, description, areaId, anonymous,
                reporterName, reporterPhone, latitude, longitude, locationAddress, honeypot
        );
        return ResponseEntity.ok(createAndTriageReport(req, sanitizedImage, httpReq));
    }

    @GetMapping("/reports/track/{trackingCode}")
    public ResponseEntity<?> trackReport(@PathVariable String trackingCode) {
        return reportRepository.findByTrackingCode(trackingCode.trim().toUpperCase())
                .<ResponseEntity<?>>map(r -> {
                    Map<String, Object> body = new LinkedHashMap<>();
                    body.put("trackingCode", r.getTrackingCode());
                    body.put("category", r.getCategory());
                    body.put("title", r.getTitle());
                    body.put("areaName", r.getArea().getName());
                    body.put("priority", r.getPriority().name());
                    body.put("status", r.getStatus().name());
                    body.put("anonymous", r.isAnonymous());
                    body.put("officerNote", r.getOfficerNote() == null ? "Đang chờ cán bộ phụ trách địa bàn xác minh." : r.getOfficerNote());
                    body.put("createdAt", r.getCreatedAt());
                    body.put("updatedAt", r.getUpdatedAt());
                    return ResponseEntity.ok(body);
                })
                .orElseGet(() -> ResponseEntity.status(404)
                        .body(Map.of("error", "Không tìm thấy mã tin báo " + trackingCode)));
    }

    private Map<String, Object> createAndTriageReport(
            ReportSubmitRequest req, String sanitizedImagePath, HttpServletRequest httpReq) {
        String clientIp = RateLimitFilter.extractClientIp(httpReq);
        antiSabotageService.assertNotBlockedOrFlooding(clientIp, req.title(), req.description(), req.website());

        Area area = areaRepository.findById(req.areaId())
                .orElseThrow(() -> new IllegalArgumentException("Khu vực không tồn tại."));

        long seq = reportRepository.count() + 1;
        String code = String.format("TB-%d-%04d", Year.now().getValue(), seq);

        // 1. Kiem tra Geofencing (trong hay ngoai ban kinh dia ban xa)
        AntiSabotageService.GeoCheck geo = antiSabotageService.evaluateGeo(req.latitude(), req.longitude());

        // 2. AI phan loai muc do
        ReportTriageService.TriageResult triage = triageService.classify(req.title(), req.description(), req.category());

        // 3. Cham diem tin cay & loc chong pha / bao gia tu ngoai tinh
        AntiSabotageService.TrustAssessment trust = antiSabotageService.assessTrust(
                req.title(), req.description(), geo, req.anonymous(), sanitizedImagePath != null, triage.priority()
        );

        CitizenReport report = new CitizenReport();
        report.setTrackingCode(code);
        report.setCategory(req.category());
        report.setTitle(req.title());
        report.setDescription(req.description());
        report.setAnonymous(req.anonymous());
        if (!req.anonymous()) {
            report.setReporterName(req.reporterName());
            report.setReporterPhone(req.reporterPhone());
        }
        report.setArea(area);
        report.setLatitude(req.latitude() != null ? req.latitude() : area.getCenterLat());
        report.setLongitude(req.longitude() != null ? req.longitude() : area.getCenterLng());
        report.setLocationAddress(req.locationAddress());
        report.setGeoStatus(geo.status());
        report.setDistanceKm(geo.distanceKm());
        report.setTrustScore(trust.score());
        report.setTrustReason(trust.reason());
        report.setSourceIp(clientIp);
        report.setImagePath(sanitizedImagePath);
        report.setPriority(trust.adjustedPriority());

        if (trust.suspectedSabotage()) {
            report.setStatus(CitizenReport.Status.TIN_GIA_PHA_HOAI);
            auditLogService.record("citizen", "PUBLIC", "SUSPECTED_SABOTAGE", code,
                    "Cách ly tin nghi ngờ chống phá/báo giả từ IP " + clientIp, httpReq);
        } else if (trust.adjustedPriority() == CitizenReport.Priority.TIN_RAC) {
            report.setStatus(CitizenReport.Status.DA_LOC_RAC);
        } else {
            report.setStatus(CitizenReport.Status.MOI_TIEP_NHAN);
        }

        report.setAiSummary(triage.summary());
        report.setAiSuggestedAction(triage.suggestedAction());

        CitizenReport saved = reportRepository.save(report);

        // Chi day coi bao dong thoi gian thuc khi khong phai tin rac / pha hoai
        if (saved.getPriority() != CitizenReport.Priority.TIN_RAC
                && saved.getStatus() != CitizenReport.Status.TIN_GIA_PHA_HOAI) {
            alertBroadcaster.broadcastReport(saved);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("trackingCode", saved.getTrackingCode());
        res.put("priority", saved.getPriority().name());
        res.put("status", saved.getStatus().name());
        res.put("geoStatus", saved.getGeoStatus().name());
        res.put("distanceKm", saved.getDistanceKm());
        res.put("trustScore", saved.getTrustScore());
        res.put("aiSummary", saved.getAiSummary());
        res.put("exifStripped", sanitizedImagePath != null);
        res.put("message", saved.getPriority() == CitizenReport.Priority.KHAN_CAP
                ? "Tin báo đã được xác định Khẩn cấp và chuyển ngay đến Chỉ huy cùng Cảnh sát khu vực."
                : (saved.getGeoStatus() == CitizenReport.GeoStatus.NGOAI_DIA_BAN
                    ? "Đã tiếp nhận tin báo gửi từ ngoài địa bàn. Trực ban Công an xã sẽ kiểm tra, xác minh nguồn tin."
                    : "Đã tiếp nhận tin báo thành công. Lưu mã tra cứu để theo dõi tiến độ xử lý."));
        return res;
    }

    public record AskRequest(@NotBlank(message = "Vui lòng nhập câu hỏi") String question) {}

    public record ReportSubmitRequest(
            @NotBlank String category,
            @NotBlank String title,
            @NotBlank String description,
            @NotNull Long areaId,
            boolean anonymous,
            String reporterName,
            String reporterPhone,
            Double latitude,
            Double longitude,
            String locationAddress,
            String website // Honeypot chong bot tu dong
    ) {}
}
