package vn.congan.xaso.entity;

import jakarta.persistence.*;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "field_logs")
public class FieldLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "officer_id", nullable = false)
    private OfficerUser officer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "area_id", nullable = false)
    private Area area;

    @Column(nullable = false, length = 64)
    private String logType; // TUAN_TRA, KIEM_TRA_CU_TRU, NHAC_LICH

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String note;

    private Double latitude;
    private Double longitude;
    private LocalDate reminderDate;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public FieldLog() {}

    public Long getId() { return id; }
    public OfficerUser getOfficer() { return officer; }
    public void setOfficer(OfficerUser officer) { this.officer = officer; }
    public Area getArea() { return area; }
    public void setArea(Area area) { this.area = area; }
    public String getLogType() { return logType; }
    public void setLogType(String logType) { this.logType = logType; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public LocalDate getReminderDate() { return reminderDate; }
    public void setReminderDate(LocalDate reminderDate) { this.reminderDate = reminderDate; }
    public Instant getCreatedAt() { return createdAt; }
}
