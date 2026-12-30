package vn.congan.xaso.controller;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import vn.congan.xaso.entity.AuditLog;
import vn.congan.xaso.entity.BlockedIp;
import vn.congan.xaso.entity.CitizenReport;
import vn.congan.xaso.entity.Enterprise;
import vn.congan.xaso.repository.AuditLogRepository;
import vn.congan.xaso.repository.BlockedIpRepository;
import vn.congan.xaso.repository.CitizenReportRepository;
import vn.congan.xaso.repository.EnterpriseRepository;
import vn.congan.xaso.security.JwtAuthFilter.OfficerPrincipal;
import vn.congan.xaso.service.AuditLogService;
import vn.congan.xaso.service.EnterpriseExcelImporter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/commander")
public class CommanderController {

    private final AuditLogRepository auditLogRepository;
    private final CitizenReportRepository reportRepository;
    private final BlockedIpRepository blockedIpRepository;
    private final EnterpriseRepository enterpriseRepository;
    private final EnterpriseExcelImporter enterpriseExcelImporter;
    private final AuditLogService auditLogService;

    public CommanderController(AuditLogRepository auditLogRepository,
                               CitizenReportRepository reportRepository,
                               BlockedIpRepository blockedIpRepository,
                               EnterpriseRepository enterpriseRepository,
                               EnterpriseExcelImporter enterpriseExcelImporter,
                               AuditLogService auditLogService) {
        this.auditLogRepository = auditLogRepository;
        this.reportRepository = reportRepository;
        this.blockedIpRepository = blockedIpRepository;
        this.enterpriseRepository = enterpriseRepository;
        this.enterpriseExcelImporter = enterpriseExcelImporter;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> getAuditLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @GetMapping("/blocked-ips")
    public List<BlockedIp> getBlockedIps() {
        return blockedIpRepository.findAll();
    }

    @DeleteMapping("/blocked-ips/{id}")
    public ResponseEntity<?> unblockIp(@PathVariable Long id,
                                       @AuthenticationPrincipal OfficerPrincipal principal,
                                       HttpServletRequest httpReq) {
        return blockedIpRepository.findById(id)
                .<ResponseEntity<?>>map(ip -> {
                    blockedIpRepository.delete(ip);
                    auditLogService.record(principal.username(), principal.role(), "UNBLOCK_IP",
                            ip.getIpAddress(), "Gỡ khóa địa chỉ mạng khỏi danh sách giám sát", httpReq);
                    return ResponseEntity.ok(Map.of("message", "Đã gỡ khóa IP " + ip.getIpAddress()));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /**
     * Danh dau tin bao gia co y pha hoai & dua IP vao danh sach chan tam thoi
     * (luu ho so truy vet phuc vu xu ly theo Khoan 3 Dieu 7 Nghi dinh 144/2021/ND-CP).
     */
    @PostMapping("/reports/{id}/flag-false")
    public ResponseEntity<?> flagFalseReport(
            @PathVariable Long id,
            @RequestBody(required = false) FlagFalseRequest req,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) {
        CitizenReport report = reportRepository.findById(id).orElse(null);
        if (report == null) {
            return ResponseEntity.notFound().build();
        }

        boolean blockIp = req == null || req.blockSourceIp();
        String reason = (req != null && req.reason() != null && !req.reason().isBlank())
                ? req.reason()
                : "Xác minh là tin báo giả / cố ý phá hoại (lưu chứng cứ theo K3 Đ7 NĐ 144/2021/NĐ-CP)";

        report.setStatus(CitizenReport.Status.TIN_GIA_PHA_HOAI);
        report.setPriority(CitizenReport.Priority.TIN_RAC);
        report.setTrustScore(5);
        report.setOfficerNote(reason);
        report.setUpdatedAt(Instant.now());
        reportRepository.save(report);

        boolean ipWasBlocked = false;
        if (blockIp && report.getSourceIp() != null && !report.getSourceIp().isBlank()
                && !blockedIpRepository.existsByIpAddress(report.getSourceIp())) {
            blockedIpRepository.save(new BlockedIp(report.getSourceIp(), reason, principal.username()));
            ipWasBlocked = true;
        }

        auditLogService.record(principal.username(), principal.role(), "FLAG_FALSE_REPORT",
                report.getTrackingCode(),
                reason + (ipWasBlocked ? " | Đã chặn IP: " + report.getSourceIp() : ""),
                httpReq);

        return ResponseEntity.ok(Map.of(
                "trackingCode", report.getTrackingCode(),
                "status", report.getStatus().name(),
                "ipBlocked", ipWasBlocked,
                "message", ipWasBlocked
                        ? "Đã đánh dấu tin báo giả và tạm khóa địa chỉ nguồn gửi tin."
                        : "Đã đánh dấu tin báo giả và lưu nhật ký truy vết."
        ));
    }

    /**
     * Truong don (2FA) nap danh sach doanh nghiep KCN tu file Excel (.xls/.xlsx) truc tiep len Cloud DB.
     * SDT lien he duoc ma hoa AES-256 tu dong truoc khi luu xuong PostgreSQL.
     */
    @PostMapping(value = "/enterprises/import-excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<?> importEnterprisesExcel(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal OfficerPrincipal principal,
            HttpServletRequest httpReq) throws IOException {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Vui lòng chọn tệp Excel (.xls hoặc .xlsx)."));
        }
        List<Enterprise> imported = enterpriseExcelImporter.importFromStream(file.getInputStream());
        if (imported.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Không đọc được danh sách doanh nghiệp từ tệp Excel này."));
        }
        enterpriseRepository.deleteAll();
        enterpriseRepository.flush();
        enterpriseRepository.saveAll(imported);

        auditLogService.record(principal.username(), principal.role(), "IMPORT_ENTERPRISES",
                "enterprises:" + imported.size(),
                "Nạp mới " + imported.size() + " doanh nghiệp KCN từ tệp Excel (đã mã hóa AES-256 thông tin liên hệ)",
                httpReq);

        return ResponseEntity.ok(Map.of(
                "imported", imported.size(),
                "message", "Đã nạp thành công " + imported.size() + " doanh nghiệp KCN Bắc Đồng Phú vào cơ sở dữ liệu bảo mật."
        ));
    }

    public record FlagFalseRequest(boolean blockSourceIp, String reason) {}
}
