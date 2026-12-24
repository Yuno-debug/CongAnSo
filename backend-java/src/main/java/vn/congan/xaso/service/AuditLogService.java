package vn.congan.xaso.service;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Service;
import vn.congan.xaso.entity.AuditLog;
import vn.congan.xaso.repository.AuditLogRepository;
import vn.congan.xaso.security.RateLimitFilter;

@Service
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public AuditLogService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    public void record(String username, String role, String action, String targetRef,
                       String detail, HttpServletRequest request) {
        String ip = request != null ? RateLimitFilter.extractClientIp(request) : "system";
        String ua = request != null ? request.getHeader("User-Agent") : "system";
        if (ua != null && ua.length() > 155) {
            ua = ua.substring(0, 155);
        }
        auditLogRepository.save(new AuditLog(username, role, action, targetRef, detail, ip, ua));
    }
}
