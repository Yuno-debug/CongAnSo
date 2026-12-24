package vn.congan.xaso.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "officer_users")
public class OfficerUser {

    public enum Role {
        CHI_HUY,   // Chi huy Cong an xa - xem toan dia ban + Audit Log
        CSKV,      // Canh sat khu vuc - chi xem khu vuc duoc phan cong
        TIEP_DAN   // Can bo tiep dan / truc ban
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String username;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, length = 64)
    private String rankTitle; // Vi du: "Thieu ta", "Dai uy"

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Role role;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "area_id")
    private Area assignedArea; // null neu la CHI_HUY (toan dia ban)

    @Column(nullable = false, length = 16)
    private String demoOtpCode = "123456"; // Demo 2FA OTP

    @Column(nullable = false)
    private boolean active = true;

    public OfficerUser() {}

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getRankTitle() { return rankTitle; }
    public void setRankTitle(String rankTitle) { this.rankTitle = rankTitle; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public Area getAssignedArea() { return assignedArea; }
    public void setAssignedArea(Area assignedArea) { this.assignedArea = assignedArea; }
    public String getDemoOtpCode() { return demoOtpCode; }
    public void setDemoOtpCode(String demoOtpCode) { this.demoOtpCode = demoOtpCode; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
