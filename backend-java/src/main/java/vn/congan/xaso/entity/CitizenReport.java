package vn.congan.xaso.entity;

import jakarta.persistence.*;
import vn.congan.xaso.security.AesGcmEncryptor;

import java.time.Instant;

@Entity
@Table(name = "citizen_reports")
public class CitizenReport {

    public enum Priority {
        KHAN_CAP,     // Do - Danh nhau, cuop giat, chay no, vu khi
        CAN_XU_LY,    // Vang - Cu tru, tranh chap, tieng on, lua dao
        TIN_RAC       // Xam - Spam, quang cao, nghi ngo pha hoai
    }

    public enum Status {
        MOI_TIEP_NHAN,
        DANG_XAC_MINH,
        DA_XU_LY,
        DA_LOC_RAC,
        TIN_GIA_PHA_HOAI
    }

    public enum GeoStatus {
        TRONG_DIA_BAN,   // GPS nam trong ban kinh xa/phuong
        NGOAI_DIA_BAN,   // Gui tu tinh/huyen khac (cach xa tam xa)
        CHUA_CO_GPS      // Nguoi dan khong bat GPS
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String trackingCode;

    @Column(nullable = false, length = 64)
    private String category;

    @Column(nullable = false, length = 180)
    private String title;

    @Convert(converter = AesGcmEncryptor.class)
    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private boolean anonymous = true;

    @Convert(converter = AesGcmEncryptor.class)
    @Column(length = 512)
    private String reporterName;

    @Convert(converter = AesGcmEncryptor.class)
    @Column(length = 512)
    private String reporterPhone;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "area_id", nullable = false)
    private Area area;

    private Double latitude;
    private Double longitude;

    @Column(length = 255)
    private String locationAddress;

    @Enumerated(EnumType.STRING)
    @Column(length = 24)
    private GeoStatus geoStatus = GeoStatus.CHUA_CO_GPS;

    private Double distanceKm;

    private Integer trustScore = 70; // 0 - 100

    @Column(length = 255)
    private String trustReason;

    @Column(length = 64)
    private String sourceIp;

    @Column(length = 255)
    private String imagePath;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Priority priority = Priority.CAN_XU_LY;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private Status status = Status.MOI_TIEP_NHAN;

    @Column(columnDefinition = "TEXT")
    private String aiSummary;

    @Column(columnDefinition = "TEXT")
    private String aiSuggestedAction;

    @Column(columnDefinition = "TEXT")
    private String officerNote;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    private Instant updatedAt = Instant.now();

    public CitizenReport() {}

    public Long getId() { return id; }
    public String getTrackingCode() { return trackingCode; }
    public void setTrackingCode(String trackingCode) { this.trackingCode = trackingCode; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public boolean isAnonymous() { return anonymous; }
    public void setAnonymous(boolean anonymous) { this.anonymous = anonymous; }
    public String getReporterName() { return reporterName; }
    public void setReporterName(String reporterName) { this.reporterName = reporterName; }
    public String getReporterPhone() { return reporterPhone; }
    public void setReporterPhone(String reporterPhone) { this.reporterPhone = reporterPhone; }
    public Area getArea() { return area; }
    public void setArea(Area area) { this.area = area; }
    public Double getLatitude() { return latitude; }
    public void setLatitude(Double latitude) { this.latitude = latitude; }
    public Double getLongitude() { return longitude; }
    public void setLongitude(Double longitude) { this.longitude = longitude; }
    public String getLocationAddress() { return locationAddress; }
    public void setLocationAddress(String locationAddress) { this.locationAddress = locationAddress; }
    public GeoStatus getGeoStatus() { return geoStatus; }
    public void setGeoStatus(GeoStatus geoStatus) { this.geoStatus = geoStatus; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public int getTrustScore() { return trustScore == null ? 70 : trustScore; }
    public void setTrustScore(int trustScore) { this.trustScore = trustScore; }
    public String getTrustReason() { return trustReason; }
    public void setTrustReason(String trustReason) { this.trustReason = trustReason; }
    public String getSourceIp() { return sourceIp; }
    public void setSourceIp(String sourceIp) { this.sourceIp = sourceIp; }
    public String getImagePath() { return imagePath; }
    public void setImagePath(String imagePath) { this.imagePath = imagePath; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public String getAiSummary() { return aiSummary; }
    public void setAiSummary(String aiSummary) { this.aiSummary = aiSummary; }
    public String getAiSuggestedAction() { return aiSuggestedAction; }
    public void setAiSuggestedAction(String aiSuggestedAction) { this.aiSuggestedAction = aiSuggestedAction; }
    public String getOfficerNote() { return officerNote; }
    public void setOfficerNote(String officerNote) { this.officerNote = officerNote; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
