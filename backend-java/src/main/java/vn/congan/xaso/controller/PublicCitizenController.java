package vn.congan.xaso.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.congan.xaso.entity.Area;
import vn.congan.xaso.entity.CitizenReport;
import vn.congan.xaso.repository.AreaRepository;
import vn.congan.xaso.repository.CitizenReportRepository;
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
    private final LlmClient llmClient;

    public PublicCitizenController(AreaRepository areaRepository,
                                   CitizenReportRepository reportRepository,
                                   LegalRagService legalRagService,
                                   ReportTriageService triageService,
                                   ImageSanitizerService imageSanitizerService,
                                   AlertBroadcaster alertBroadcaster,
                                   LlmClient llmClient) {
        this.areaRepository = areaRepository;
        this.reportRepository = reportRepository;
        this.legalRagService = legalRagService;
        this.triageService = triageService;
        this.imageSanitizerService = imageSanitizerService;
        this.alertBroadcaster = alertBroadcaster;
        this.llmClient = llmClient;
    }

    @GetMapping("/health-info")
    public Map<String, Object> healthInfo() {
        return Map.of(
                "status", "UP",
                "service", "Trợ lý ảo Công an xã số",
                "aiMode", llmClient.getActiveMode(),
                "aiModel", llmClient.getActiveModelLabel(),
                "piiProtection", "AES-256-GCM At-Rest + PII Masking + EXIF Strip"
        );
    }

    @GetMapping("/areas")
    public List<Area> getAreas() {
        return areaRepository.findAll();
    }

    @GetMapping("/quick-questions")
    public List<String> quickQuestions() {
        return List.of(
                "Đăng ký tạm trú cần những giấy tờ gì?",
                "Chủ nhà trọ thông báo lưu trú cho khách như thế nào?",
                "Xin Giấy xác nhận thông tin cư trú CT07 mất bao lâu?",
                "Đăng ký tài khoản định danh VNeID mức 2 ở đâu?",
                "Thủ tục đăng ký thường trú cần điều kiện gì?"
        );
    }

    @PostMapping("/assistant/ask")
    public LegalRagService.RagAnswer askAssistant(@Valid @RequestBody AskRequest req) {
        return legalRagService.ask(req.question(), false);
    }

    @PostMapping(value = "/reports", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<?> submitReportJson(@Valid @RequestBody ReportSubmitRequest req) {
        return ResponseEntity.ok(createAndTriageReport(req, null));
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
            @RequestPart(value = "photo", required = false) MultipartFile photo
    ) throws IOException {
        String sanitizedImage = imageSanitizerService.saveSanitizedImage(photo);
        ReportSubmitRequest req = new ReportSubmitRequest(
                category, title, description, areaId, anonymous, reporterName, reporterPhone, latitude, longitude
        );
        return ResponseEntity.ok(createAndTriageReport(req, sanitizedImage));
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

    private Map<String, Object> createAndTriageReport(ReportSubmitRequest req, String sanitizedImagePath) {
        Area area = areaRepository.findById(req.areaId())
                .orElseThrow(() -> new IllegalArgumentException("Khu vực không tồn tại."));

        long seq = reportRepository.count() + 1;
        String code = String.format("TB-%d-%04d", Year.now().getValue(), seq);

        ReportTriageService.TriageResult triage = triageService.classify(req.title(), req.description(), req.category());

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
        report.setImagePath(sanitizedImagePath);
        report.setPriority(triage.priority());
        report.setStatus(triage.priority() == CitizenReport.Priority.TIN_RAC
                ? CitizenReport.Status.DA_LOC_RAC
                : CitizenReport.Status.MOI_TIEP_NHAN);
        report.setAiSummary(triage.summary());
        report.setAiSuggestedAction(triage.suggestedAction());

        CitizenReport saved = reportRepository.save(report);

        // Day canh bao thoi gian thuc (SSE) toi Chi huy & CSKV khu vuc
        if (saved.getPriority() != CitizenReport.Priority.TIN_RAC) {
            alertBroadcaster.broadcastReport(saved);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("trackingCode", saved.getTrackingCode());
        res.put("priority", saved.getPriority().name());
        res.put("status", saved.getStatus().name());
        res.put("aiSummary", saved.getAiSummary());
        res.put("exifStripped", sanitizedImagePath != null);
        res.put("message", saved.getPriority() == CitizenReport.Priority.KHAN_CAP
                ? "Tin báo được AI xác định KHẨN CẤP và đã chuyển ngay tới Chỉ huy & CSKV khu vực!"
                : "Đã tiếp nhận tin báo thành công. Lưu mã tra cứu để theo dõi tiến độ xử lý.");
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
            Double longitude
    ) {}
}
