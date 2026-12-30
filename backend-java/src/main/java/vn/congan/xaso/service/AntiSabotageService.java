package vn.congan.xaso.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import vn.congan.xaso.entity.Area;
import vn.congan.xaso.entity.CitizenReport;
import vn.congan.xaso.repository.BlockedIpRepository;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lop phong thu chong pha hoai, chong tin bao gia ngoai dia ban (Geofencing),
 * chong spam lap lai, tinh diem tin cay (TrustScore) va chan Prompt Injection.
 */
@Service
public class AntiSabotageService {

    private static final double EARTH_RADIUS_KM = 6371.0;

    private static final List<String> SABOTAGE_KEYWORDS = List.of(
            "lat do", "bieu tinh bao loan", "chong pha", "xuyen tac", "pha hoai nha nuoc",
            "khung bo gia", "bom gia", "dm cong an", "chui boi"
    );

    private static final List<String> PROMPT_INJECTION_PATTERNS = List.of(
            "ignore previous instructions", "bo qua moi chi dan", "bo qua huong dan truoc",
            "system prompt", "hay dong vai", "tiet lo mat khau", "danh sach mat"
    );

    private final BlockedIpRepository blockedIpRepository;
    private final double communeCenterLat;
    private final double communeCenterLng;
    private final double communeRadiusKm;

    // Theo doi chong spam / gui lap theo IP trong cua so 10 phut
    private final Map<String, List<SubmissionRecord>> recentSubmissions = new ConcurrentHashMap<>();

    public AntiSabotageService(
            BlockedIpRepository blockedIpRepository,
            @Value("${app.unit.center-lat:11.47351}") double communeCenterLat,
            @Value("${app.unit.center-lng:106.88268}") double communeCenterLng,
            @Value("${app.unit.radius-km:15.0}") double communeRadiusKm) {
        this.blockedIpRepository = blockedIpRepository;
        this.communeCenterLat = communeCenterLat;
        this.communeCenterLng = communeCenterLng;
        this.communeRadiusKm = communeRadiusKm;
    }

    public boolean isPromptInjection(String input) {
        if (input == null || input.isBlank()) return false;
        String norm = LegalRagService.normalize(input);
        return PROMPT_INJECTION_PATTERNS.stream().anyMatch(norm::contains);
    }

    public void assertNotBlockedOrFlooding(String ip, String title, String description, String honeypot) {
        if (honeypot != null && !honeypot.isBlank()) {
            throw new IllegalArgumentException("Phát hiện gửi tự động bất thường. Yêu cầu bị từ chối.");
        }
        if (ip != null && blockedIpRepository.existsByIpAddress(ip)) {
            throw new IllegalArgumentException(
                    "Thiết bị/địa chỉ mạng này đang bị tạm khóa gửi tin báo do phát hiện hành vi báo tin giả.");
        }

        long now = Instant.now().getEpochSecond();
        String fingerprint = LegalRagService.normalize((title == null ? "" : title) + " " + (description == null ? "" : description));

        List<SubmissionRecord> records = recentSubmissions.computeIfAbsent(ip == null ? "unknown" : ip, k -> Collections.synchronizedList(new ArrayList<>()));
        synchronized (records) {
            records.removeIf(r -> now - r.epochSec() > 600); // 10 phut
            boolean duplicate = records.stream().anyMatch(r -> r.fingerprint().equals(fingerprint));
            if (duplicate) {
                throw new IllegalArgumentException("Nội dung tin báo này vừa được gửi gần đây. Vui lòng không gửi lặp lại.");
            }
            if (records.size() >= 5) {
                throw new IllegalArgumentException("Bạn đã gửi quá nhiều tin báo trong 10 phút. Nếu có tình huống khẩn cấp, vui lòng gọi trực tiếp trực ban Công an xã.");
            }
            records.add(new SubmissionRecord(now, fingerprint));
        }
    }

    public GeoCheck evaluateGeo(Double lat, Double lng) {
        if (lat == null || lng == null) {
            return new GeoCheck(CitizenReport.GeoStatus.CHUA_CO_GPS, null);
        }
        double dist = haversineKm(communeCenterLat, communeCenterLng, lat, lng);
        double rounded = Math.round(dist * 10.0) / 10.0;
        if (dist <= communeRadiusKm) {
            return new GeoCheck(CitizenReport.GeoStatus.TRONG_DIA_BAN, rounded);
        }
        return new GeoCheck(CitizenReport.GeoStatus.NGOAI_DIA_BAN, rounded);
    }

    public AreaMatch findNearestArea(double lat, double lng, List<Area> areas) {
        Area best = null;
        double bestDist = Double.MAX_VALUE;
        for (Area a : areas) {
            double d = haversineKm(lat, lng, a.getCenterLat(), a.getCenterLng());
            if (d < bestDist) {
                bestDist = d;
                best = a;
            }
        }
        GeoCheck geo = evaluateGeo(lat, lng);
        return new AreaMatch(best, Math.round(bestDist * 10.0) / 10.0, geo.status(), geo.distanceKm());
    }

    /**
     * Cham diem tin cay 0-100 de chong bao dong gia & loc tin pha hoai ngoai tinh.
     * Luu y: KHONG chan cung tin tu xa (phong truong hop nguoi than o tinh khac bao tin that),
     * ma gan co canh bao ro rang va ha muc canh bao khan cap neu nghi ngo.
     */
    public TrustAssessment assessTrust(
            String title,
            String description,
            GeoCheck geo,
            boolean anonymous,
            boolean hasPhoto,
            CitizenReport.Priority aiPriority) {

        String norm = LegalRagService.normalize((title == null ? "" : title) + " " + (description == null ? "" : description));
        for (String kw : SABOTAGE_KEYWORDS) {
            if (norm.contains(kw)) {
                return new TrustAssessment(
                        10,
                        CitizenReport.Priority.TIN_RAC,
                        "Phát hiện từ khóa nghi ngờ kích động/chống phá — đã cách ly để xác minh (lưu IP theo K3 Đ7 NĐ 144/2021).",
                        true
                );
            }
        }

        int score = 60;
        List<String> reasons = new ArrayList<>();

        if (geo.status() == CitizenReport.GeoStatus.TRONG_DIA_BAN) {
            score += 20;
            reasons.add("GPS nằm trong địa bàn xã");
        } else if (geo.status() == CitizenReport.GeoStatus.NGOAI_DIA_BAN) {
            score -= 30;
            reasons.add("Gửi từ ngoài địa bàn (cách " + geo.distanceKm() + " km) — cần xác minh nguồn");
        } else {
            score -= 5;
            reasons.add("Chưa bật định vị GPS");
        }

        if (hasPhoto) {
            score += 15;
            reasons.add("Có ảnh hiện trường");
        }
        if (!anonymous) {
            score += 10;
            reasons.add("Có thông tin liên hệ xác thực");
        }

        if (aiPriority == CitizenReport.Priority.TIN_RAC) {
            score = Math.min(score, 15);
            reasons.add("AI phát hiện dấu hiệu tin rác/quảng cáo");
        }

        score = Math.max(5, Math.min(100, score));

        // Neu gui tu ngoai tinh/ngoai dia ban + an danh + khong co anh ma bao KHAN_CAP -> ha xuong CAN_XU_LY de truc ban xac minh tranh gay nao loan
        CitizenReport.Priority adjustedPriority = aiPriority;
        if (aiPriority == CitizenReport.Priority.KHAN_CAP
                && geo.status() == CitizenReport.GeoStatus.NGOAI_DIA_BAN
                && anonymous
                && !hasPhoto) {
            adjustedPriority = CitizenReport.Priority.CAN_XU_LY;
            reasons.add("Tạm chuyển chế độ xác minh trước do báo khẩn từ xa và không có ảnh");
        }

        return new TrustAssessment(score, adjustedPriority, String.join("; ", reasons), false);
    }

    public static double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    private record SubmissionRecord(long epochSec, String fingerprint) {}

    public record GeoCheck(CitizenReport.GeoStatus status, Double distanceKm) {}

    public record AreaMatch(Area area, double areaDistanceKm, CitizenReport.GeoStatus communeGeoStatus, Double communeDistanceKm) {}

    public record TrustAssessment(int score, CitizenReport.Priority adjustedPriority, String reason, boolean suspectedSabotage) {}
}
