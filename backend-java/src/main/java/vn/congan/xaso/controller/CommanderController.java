package vn.congan.xaso.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.congan.xaso.entity.AuditLog;
import vn.congan.xaso.repository.AuditLogRepository;

import java.util.List;

@RestController
@RequestMapping("/api/commander")
public class CommanderController {

    private final AuditLogRepository auditLogRepository;

    public CommanderController(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @GetMapping("/audit-logs")
    public List<AuditLog> getAuditLogs() {
        return auditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }
}
