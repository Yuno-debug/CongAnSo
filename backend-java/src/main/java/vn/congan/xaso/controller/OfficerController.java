package vn.congan.xaso.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import vn.congan.xaso.entity.Area;
import vn.congan.xaso.entity.CitizenReport;
import vn.congan.xaso.entity.Enterprise;
import vn.congan.xaso.entity.FieldLog;
import vn.congan.xaso.entity.OfficerUser;
import vn.congan.xaso.repository.AreaRepository;
import vn.congan.xaso.repository.CitizenReportRepository;
import vn.congan.xaso.repository.EnterpriseRepository;
import vn.congan.xaso.repository.FieldLogRepository;
import vn.congan.xaso.repository.OfficerUserRepository;
import vn.congan.xaso.security.JwtAuthFilter.OfficerPrincipal;
import vn.congan.xaso.service.*;

import java.io.IOException;
import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/officer")
public class OfficerController {

    private final LegalRagService legalRagService;
    private final DocxFormService docxFormService;
    private final CitizenReportRepository reportRepository;
    private final FieldLogRepository fieldLogRepository;
    private final AreaRepository areaRepository;
    private final OfficerUserRepository officerUserRepository;
    private final EnterpriseRepository enterpriseRepository;
    private final AuditLogService auditLogService;
    private final AlertBroadcaster alertBroadcaster;
    private final ImageSanitizerService imageSanitizerService;

    public OfficerController(LegalRagService legalRagService,
                             DocxFormService docxFormService,
                             CitizenReportRepository reportRepository,
                             FieldLogRepository fieldLogRepository,
                             AreaRepository areaRepository,
                             OfficerUserRepository officerUserRepository,
                             EnterpriseRepository enterpriseRepository,
                             AuditLogService auditLogService,
                             AlertBroadcaster alertBroadcaster,
                             ImageSanitizerService imageSanitizerService) {
        this.legalRagService = legalRagService;
        this.docxFormService = docxFormService;
        this.reportRepository = reportRepository;
        this.fieldLogRepository = fieldLogRepository;
        this.areaRepository = areaRepository;
        this.officerUserRepository = officerUserRepository;
        this.enterpriseRepository = enterpriseRepository;
        this.auditLogService = auditLogService;
        this.alertBroadcaster = alertBroadcaster;
        this.imageSanitizerService = imageSanitizerService;
    }

    @GetMapping("/quick-questions")
    public List<String> officerQuickQuestions() {
        return List.of(
                "Khai báo tạm trú cho người nước ngoài theo Thông tư 87/2026/TT-BCA?",
                "Quy định quản lý người lao động nước ngoài theo Nghị định 393/2026/NĐ-CP?",
                "Mức phạt không khai báo tạm trú theo Điều 9 và Điều 18 Nghị định 144/2021?",
                "Trình tự tiếp nhận, xử lý ban đầu tố giác tin báo tội phạm?"
        );
    }

    /**
     * Chi Can bo dang nhap 2FA moi duoc tra cuu danh sach 70 doanh nghiep KCN.
     * Mac dinh che so dien thoai dai dien; muon xem day du phai goi /{id}?unmask=true (ghi Audit Log).
     */
    @GetMapping("/enterprises")
    public Map<String, Object> listEnterprises(
            @RequestParam(required = false) String zone,
            @RequestParam(required = false) Boolean fdiOnly,
            @RequestParam(required = false) String q) {
        List<Enterprise> all = enterpriseRepository.findAllByOrderByZoneCodeAscNameAsc();
        String normQ = LegalRagService.normalize(q == null ? "" : q);

        List<Map<String, Object>> filtered = all.stream()
                .filter(e -> zone == null || zone.isBlank() || "ALL".equalsIgnoreCase(zone) || zone.equalsIgnoreCase(e.getZoneCode()))
                .filter(e -> fdiOnly == null || !fdiOnly || e.isFdi())
                .filter(e -> normQ.isBlank()
                        || LegalRagService.normalize(e.getName()).contains(normQ)
                        || LegalRagService.normalize(e.getLotLocation()).contains(normQ)
                        || LegalRagService.normalize(e.getNationality()).contains(normQ)
                        || LegalRagService.normalize(e.getIndustry()).contains(normQ))
                .map(e -> toEnterpriseDto(e, false))
                .toList();

        long khuACount = all.stream().filter(e -> e.getZoneCode().startsWith("KHU_A")).count();
        long khuBCount = all.stream().filter(e -> "KHU_B".equals(e.getZoneCode())).count();
        long fdiCount = all.stream().filter(Enterprise::isFdi).count();
        long activeCount = all.stream().filter(e -> e.getStatus() == Enterprise.OperatingStatus.DANG_HOAT_DONG).count();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("stats", Map.of(
                "total", all.size(),
                "khuA", khuACount,
                "khuB", khuBCount,
                "fdi", fdiCount,
                "active", activeCount
        ));
        res.put("items", filtered);
        return res;
    }

    @GetMapping("/enterprises/{id}")
    public ResponseEntity<?> getEnterpriseDetail(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean unmask,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        Enterprise e = enterpriseRepository.findById(id).orElse(null);
        if (e == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Không tìm thấy doanh nghiệp."));
        }
        auditLogService.record(principal.username(), principal.role(),
                unmask ? "UNMASK_ENTERPRISE_CONTACT" : "VIEW_ENTERPRISE",
                "dn:" + e.getId(),
                (unmask ? "Mở xem SĐT liên hệ đại diện " : "Xem hồ sơ ") + e.getName(),
                httpReq);
        return ResponseEntity.ok(toEnterpriseDto(e, unmask));
    }

    @PostMapping("/assistant/ask")
    public LegalRagService.RagAnswer askLegal(
            @Valid @RequestBody PublicCitizenController.AskRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        auditLogService.record(principal.username(), principal.role(), "ASK_LEGAL_AI", "rag",
                "Tra cứu pháp luật nghiệp vụ", httpReq);
        return legalRagService.ask(req.question(), true);
    }

    @PostMapping("/forms/extract")
    public DocxFormService.ExtractedFormDraft extractForm(
            @Valid @RequestBody FormExtractRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        auditLogService.record(principal.username(), principal.role(), "EXTRACT_FORM_AI", req.formType(),
                "Trích xuất biểu mẫu với lớp bảo mật PII Masking", httpReq);
        return docxFormService.extractDraft(req.narrative(), req.formType());
    }

    @PostMapping("/forms/generate-docx")
    public ResponseEntity<byte[]> generateDocx(
            @RequestBody DocxFormService.FormRenderRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) throws IOException {
        OfficerUser officer = officerUserRepository.findById(principal.userId()).orElseThrow();
        byte[] bytes = docxFormService.generateDocx(req, officer.getFullName(), officer.getRankTitle());

        auditLogService.record(principal.username(), principal.role(), "GENERATE_DOCX",
                req.formTitle(), "Xuất biên bản Word - CCCD: " + PiiMaskingService.maskDisplayValue(req.citizenCccd()), httpReq);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bien-ban-cong-an-xa.docx\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document"))
                .body(bytes);
    }

    @GetMapping("/reports")
    public List<Map<String, Object>> listReports(@AuthenticationPrincipal OfficerPrincipal principal) {
        List<CitizenReport> reports = principal.isCommander() || principal.areaId() == null
                ? reportRepository.findAllByOrderByCreatedAtDesc()
                : reportRepository.findByAreaIdOrderByCreatedAtDesc(principal.areaId());

        return reports.stream().map(r -> toReportSummary(r, false)).toList();
    }

    @GetMapping("/reports/{id}")
    public ResponseEntity<?> getReportDetail(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean unmask,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        CitizenReport report = reportRepository.findById(id).orElse(null);
        if (report == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Không tìm thấy tin báo."));
        }

        if (!principal.isCommander() && principal.areaId() != null
                && !principal.areaId().equals(report.getArea().getId())) {
            auditLogService.record(principal.username(), principal.role(), "ACCESS_DENIED",
                    report.getTrackingCode(), "Cố gắng truy cập tin báo ngoài khu vực được phân công (" + report.getArea().getName() + ")", httpReq);
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Từ chối truy cập: Bạn chỉ được xem tin báo thuộc khu vực được phân công."));
        }

        auditLogService.record(principal.username(), principal.role(),
                unmask ? "UNMASK_PII" : "VIEW_REPORT_DETAIL",
                report.getTrackingCode(),
                unmask ? "Mở xem thông tin liên hệ người báo tin" : "Xem chi tiết tin báo",
                httpReq);

        return ResponseEntity.ok(toReportSummary(report, unmask));
    }

    @GetMapping("/reports/{id}/photo")
    public ResponseEntity<byte[]> getReportPhoto(
            @PathVariable Long id,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) throws IOException {
        CitizenReport report = reportRepository.findById(id).orElse(null);
        if (report == null || report.getImagePath() == null) {
            return ResponseEntity.notFound().build();
        }
        if (!principal.isCommander() && principal.areaId() != null
                && !principal.areaId().equals(report.getArea().getId())) {
            auditLogService.record(principal.username(), principal.role(), "ACCESS_DENIED",
                    report.getTrackingCode(), "Chặn xem ảnh hiện trường ngoài khu vực phụ trách", httpReq);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        byte[] img = imageSanitizerService.loadSanitizedImage(report.getImagePath());
        if (img == null) {
            return ResponseEntity.notFound().build();
        }
        auditLogService.record(principal.username(), principal.role(), "VIEW_REPORT_PHOTO",
                report.getTrackingCode(), "Xem ảnh hiện trường đã xóa EXIF", httpReq);

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .body(img);
    }

    @PatchMapping("/reports/{id}/status")
    public ResponseEntity<?> updateReportStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateStatusRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        CitizenReport report = reportRepository.findById(id).orElse(null);
        if (report == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Không tìm thấy tin báo."));
        }
        if (!principal.isCommander() && principal.areaId() != null
                && !principal.areaId().equals(report.getArea().getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Không có quyền cập nhật tin báo ngoài địa bàn phụ trách."));
        }

        report.setStatus(CitizenReport.Status.valueOf(req.status()));
        if (req.officerNote() != null) {
            report.setOfficerNote(req.officerNote());
        }
        report.setUpdatedAt(Instant.now());
        reportRepository.save(report);

        auditLogService.record(principal.username(), principal.role(), "UPDATE_REPORT_STATUS",
                report.getTrackingCode(), "Chuyển trạng thái sang " + req.status(), httpReq);

        return ResponseEntity.ok(toReportSummary(report, false));
    }

    @GetMapping("/field-logs")
    public List<Map<String, Object>> listFieldLogs(@AuthenticationPrincipal OfficerPrincipal principal) {
        List<FieldLog> logs = principal.isCommander() || principal.areaId() == null
                ? fieldLogRepository.findAllByOrderByCreatedAtDesc()
                : fieldLogRepository.findByAreaIdOrderByCreatedAtDesc(principal.areaId());

        return logs.stream().map(this::toFieldLogDto).toList();
    }

    @PostMapping("/field-logs")
    public ResponseEntity<?> createFieldLog(
            @Valid @RequestBody CreateFieldLogRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        OfficerUser officer = officerUserRepository.findById(principal.userId()).orElseThrow();
        Long effectiveAreaId = (!principal.isCommander() && principal.areaId() != null) ? principal.areaId() : req.areaId();
        Area area = areaRepository.findById(effectiveAreaId)
                .orElseThrow(() -> new IllegalArgumentException("Khu vực không tồn tại."));

        FieldLog log = new FieldLog();
        log.setOfficer(officer);
        log.setArea(area);
        log.setLogType(req.logType());
        log.setTitle(req.title());
        log.setNote(req.note());
        log.setLatitude(req.latitude() != null ? req.latitude() : area.getCenterLat());
        log.setLongitude(req.longitude() != null ? req.longitude() : area.getCenterLng());
        if (req.reminderDate() != null && !req.reminderDate().isBlank()) {
            log.setReminderDate(LocalDate.parse(req.reminderDate()));
        }
        FieldLog saved = fieldLogRepository.save(log);

        auditLogService.record(principal.username(), principal.role(), "CREATE_FIELD_LOG",
                "log:" + saved.getId(), "Ghi nhận hiện trường tại " + area.getName(), httpReq);

        return ResponseEntity.ok(toFieldLogDto(saved));
    }

    @GetMapping("/hotspots")
    public List<Map<String, Object>> getHotspots(@AuthenticationPrincipal OfficerPrincipal principal) {
        List<Area> areas = areaRepository.findAll();
        List<CitizenReport> reports = reportRepository.findAll();

        return areas.stream()
                .filter(a -> principal.isCommander() || principal.areaId() == null || principal.areaId().equals(a.getId()))
                .map(area -> {
                    List<CitizenReport> areaReports = reports.stream()
                            .filter(r -> r.getArea().getId().equals(area.getId())
                                    && r.getPriority() != CitizenReport.Priority.TIN_RAC
                                    && r.getStatus() != CitizenReport.Status.TIN_GIA_PHA_HOAI)
                            .toList();
                    long urgentCount = areaReports.stream().filter(r -> r.getPriority() == CitizenReport.Priority.KHAN_CAP).count();
                    long openCount = areaReports.stream().filter(r -> r.getStatus() != CitizenReport.Status.DA_XU_LY).count();

                    String riskLevel = urgentCount > 0 ? "CAO" : (openCount >= 2 ? "TRUNG_BINH" : "AN_TOAN");

                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("areaId", area.getId());
                    m.put("code", area.getCode());
                    m.put("name", area.getName());
                    m.put("lat", area.getCenterLat());
                    m.put("lng", area.getCenterLng());
                    m.put("totalReports", areaReports.size());
                    m.put("urgentReports", urgentCount);
                    m.put("openReports", openCount);
                    m.put("riskLevel", riskLevel);
                    return m;
                }).toList();
    }

    @GetMapping(value = "/alerts/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamAlerts(@AuthenticationPrincipal OfficerPrincipal principal) {
        return alertBroadcaster.subscribe(principal.areaId(), principal.isCommander());
    }

    private Map<String, Object> toReportSummary(CitizenReport r, boolean unmaskPii) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", r.getId());
        m.put("trackingCode", r.getTrackingCode());
        m.put("category", r.getCategory());
        m.put("title", r.getTitle());
        m.put("description", r.getDescription());
        m.put("anonymous", r.isAnonymous());
        if (r.isAnonymous()) {
            m.put("reporterName", "Công dân ẩn danh");
            m.put("reporterPhone", "Đã ẩn để bảo vệ người tố giác");
        } else {
            m.put("reporterName", unmaskPii ? r.getReporterName() : PiiMaskingService.maskDisplayValue(r.getReporterName()));
            m.put("reporterPhone", unmaskPii ? r.getReporterPhone() : PiiMaskingService.maskDisplayValue(r.getReporterPhone()));
        }
        m.put("areaId", r.getArea().getId());
        m.put("areaName", r.getArea().getName());
        m.put("latitude", r.getLatitude());
        m.put("longitude", r.getLongitude());
        m.put("locationAddress", r.getLocationAddress());
        m.put("geoStatus", r.getGeoStatus() != null ? r.getGeoStatus().name() : "CHUA_CO_GPS");
        m.put("distanceKm", r.getDistanceKm());
        m.put("trustScore", r.getTrustScore());
        m.put("trustReason", r.getTrustReason());
        m.put("hasPhoto", r.getImagePath() != null && !r.getImagePath().isBlank());
        m.put("priority", r.getPriority().name());
        m.put("status", r.getStatus().name());
        m.put("aiSummary", r.getAiSummary());
        m.put("aiSuggestedAction", r.getAiSuggestedAction());
        m.put("officerNote", r.getOfficerNote());
        m.put("createdAt", r.getCreatedAt());
        return m;
    }

    private Map<String, Object> toEnterpriseDto(Enterprise e, boolean unmaskContact) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", e.getId());
        m.put("zoneCode", e.getZoneCode());
        m.put("zoneName", e.getZoneName());
        m.put("name", e.getName());
        m.put("industry", e.getIndustry());
        m.put("nationality", e.getNationality());
        m.put("fdi", e.isFdi());
        m.put("lotLocation", e.getLotLocation());
        m.put("leasedAreaSqm", e.getLeasedAreaSqm());
        m.put("status", e.getStatus().name());
        m.put("hasContact", e.getContactInfo() != null && !e.getContactInfo().isBlank());
        if (e.getContactInfo() == null || e.getContactInfo().isBlank()) {
            m.put("contactInfo", "Chưa cập nhật");
        } else {
            m.put("contactInfo", unmaskContact ? e.getContactInfo() : maskContactPhone(e.getContactInfo()));
        }
        m.put("note", e.getNote());
        return m;
    }

    private String maskContactPhone(String contact) {
        return contact.replaceAll("(\\d{3})[.\\s]?\\d{3,4}[.\\s]?(\\d{3})", "$1****$2");
    }

    private Map<String, Object> toFieldLogDto(FieldLog log) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", log.getId());
        m.put("officerName", log.getOfficer().getFullName());
        m.put("areaId", log.getArea().getId());
        m.put("areaName", log.getArea().getName());
        m.put("logType", log.getLogType());
        m.put("title", log.getTitle());
        m.put("note", log.getNote());
        m.put("latitude", log.getLatitude());
        m.put("longitude", log.getLongitude());
        m.put("reminderDate", log.getReminderDate());
        m.put("createdAt", log.getCreatedAt());
        return m;
    }

    public record FormExtractRequest(
            @NotBlank(message = "Vui lòng nhập mô tả vụ việc") String narrative,
            String formType
    ) {}

    public record UpdateStatusRequest(
            @NotBlank String status,
            String officerNote
    ) {}

    public record CreateFieldLogRequest(
            @NotNull Long areaId,
            @NotBlank String logType,
            @NotBlank String title,
            @NotBlank String note,
            Double latitude,
            Double longitude,
            String reminderDate
    ) {}
}
