package vn.congan.xaso.entity;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * Danh sach IP bi Chi huy xa chan tam thoi do hanh vi bao tin gia, spam, chong pha
 * (phuc vu xu ly theo Khoan 3 Dieu 7 Nghi dinh 144/2021/ND-CP).
 */
@Entity
@Table(name = "blocked_ips")
public class BlockedIp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String ipAddress;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(nullable = false, length = 64)
    private String blockedBy;

    @Column(nullable = false)
    private Instant blockedAt = Instant.now();

    public BlockedIp() {}

    public BlockedIp(String ipAddress, String reason, String blockedBy) {
        this.ipAddress = ipAddress;
        this.reason = reason;
        this.blockedBy = blockedBy;
    }

    public Long getId() { return id; }
    public String getIpAddress() { return ipAddress; }
    public String getReason() { return reason; }
    public String getBlockedBy() { return blockedBy; }
    public Instant getBlockedAt() { return blockedAt; }
}
