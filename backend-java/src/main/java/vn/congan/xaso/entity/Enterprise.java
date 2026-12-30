package vn.congan.xaso.entity;

import jakarta.persistence.*;
import vn.congan.xaso.security.AesGcmEncryptor;

/**
 * Quan ly doanh nghiep trong KCN Bac Dong Phu.
 * Cot thong tin lien lac (ten + SDT nguoi dai dien) duoc ma hoa AES-256-GCM at-rest
 * va chi Can bo dang nhap 2FA moi duoc xem (co ghi Audit Log).
 */
@Entity
@Table(name = "enterprises")
public class Enterprise {

    public enum OperatingStatus {
        DANG_HOAT_DONG,
        DANG_XAY_DUNG,
        CHUA_XAY_DUNG,
        TAM_NGUNG
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 32)
    private String zoneCode; // KHU_A_TMDV, KHU_A_SX, KHU_B

    @Column(nullable = false, length = 120)
    private String zoneName;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(length = 255)
    private String industry;

    @Column(length = 64)
    private String nationality; // Viet Nam, Trung Quoc, Dai Loan, Han Quoc, Nhat Ban...

    @Column(nullable = false)
    private boolean fdi = false; // Doanh nghiep co von dau tu nuoc ngoai

    @Column(length = 255)
    private String lotLocation;

    private Double leasedAreaSqm;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private OperatingStatus status = OperatingStatus.DANG_HOAT_DONG;

    @Convert(converter = AesGcmEncryptor.class)
    @Column(length = 512)
    private String contactInfo;

    @Column(length = 255)
    private String note;

    public Enterprise() {}

    public Long getId() { return id; }
    public String getZoneCode() { return zoneCode; }
    public void setZoneCode(String zoneCode) { this.zoneCode = zoneCode; }
    public String getZoneName() { return zoneName; }
    public void setZoneName(String zoneName) { this.zoneName = zoneName; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getIndustry() { return industry; }
    public void setIndustry(String industry) { this.industry = industry; }
    public String getNationality() { return nationality; }
    public void setNationality(String nationality) { this.nationality = nationality; }
    public boolean isFdi() { return fdi; }
    public void setFdi(boolean fdi) { this.fdi = fdi; }
    public String getLotLocation() { return lotLocation; }
    public void setLotLocation(String lotLocation) { this.lotLocation = lotLocation; }
    public Double getLeasedAreaSqm() { return leasedAreaSqm; }
    public void setLeasedAreaSqm(Double leasedAreaSqm) { this.leasedAreaSqm = leasedAreaSqm; }
    public OperatingStatus getStatus() { return status; }
    public void setStatus(OperatingStatus status) { this.status = status; }
    public String getContactInfo() { return contactInfo; }
    public void setContactInfo(String contactInfo) { this.contactInfo = contactInfo; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
