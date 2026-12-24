package vn.congan.xaso.entity;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * Nhat ky truy vet chi-them (append-only) cho moi thao tac nhay cam.
 */
@Entity
@Table(name = "audit_logs")
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 64)
    private String actorUsername;

    @Column(nullable = false, length = 32)
    private String actorRole;

    @Column(nullable = false, length = 64)
    private String action; // LOGIN, VIEW_REPORT_DETAIL, UNMASK_PII, GENERATE_DOCX, ACCESS_DENIED

    @Column(length = 128)
    private String targetRef;

    @Column(columnDefinition = "TEXT")
    private String detail;

    @Column(length = 64)
    private String ipAddress;

    @Column(length = 160)
    private String userAgent;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public AuditLog() {}

    public AuditLog(String actorUsername, String actorRole, String action, String targetRef,
                    String detail, String ipAddress, String userAgent) {
        this.actorUsername = actorUsername;
        this.actorRole = actorRole;
        this.action = action;
        this.targetRef = targetRef;
        this.detail = detail;
        this.ipAddress = ipAddress;
        this.userAgent = userAgent;
    }

    public Long getId() { return id; }
    public String getActorUsername() { return actorUsername; }
    public String getActorRole() { return actorRole; }
    public String getAction() { return action; }
    public String getTargetRef() { return targetRef; }
    public String getDetail() { return detail; }
    public String getIpAddress() { return ipAddress; }
    public String getUserAgent() { return userAgent; }
    public Instant getCreatedAt() { return createdAt; }
}
