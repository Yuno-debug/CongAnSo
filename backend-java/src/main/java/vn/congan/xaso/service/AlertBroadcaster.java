package vn.congan.xaso.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import vn.congan.xaso.entity.CitizenReport;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * Day canh bao thoi gian thuc (SSE) toi dien thoai Chi huy & CSKV khi co tin bao moi/khan cap.
 * Chay muot tren ca Android APK lan iPhone Safari PWA.
 */
@Service
public class AlertBroadcaster {

    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe(Long areaId, boolean isCommander) {
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L); // 30 phut
        Subscriber sub = new Subscriber(emitter, areaId, isCommander);
        subscribers.add(sub);

        emitter.onCompletion(() -> subscribers.remove(sub));
        emitter.onTimeout(() -> subscribers.remove(sub));
        emitter.onError(e -> subscribers.remove(sub));

        try {
            emitter.send(SseEmitter.event().name("connected").data(Map.of("status", "CONNECTED")));
        } catch (IOException e) {
            subscribers.remove(sub);
        }
        return emitter;
    }

    public void broadcastReport(CitizenReport report) {
        Map<String, Object> payload = Map.of(
                "id", report.getId(),
                "trackingCode", report.getTrackingCode(),
                "title", report.getTitle(),
                "priority", report.getPriority().name(),
                "areaId", report.getArea().getId(),
                "areaName", report.getArea().getName(),
                "aiSummary", report.getAiSummary() == null ? "" : report.getAiSummary(),
                "createdAt", report.getCreatedAt().toString()
        );

        for (Subscriber sub : subscribers) {
            boolean matchArea = sub.isCommander() || (sub.areaId() != null && sub.areaId().equals(report.getArea().getId()));
            if (!matchArea) continue;
            try {
                sub.emitter().send(SseEmitter.event().name("report-alert").data(payload));
            } catch (IOException ex) {
                subscribers.remove(sub);
            }
        }
    }

    private record Subscriber(SseEmitter emitter, Long areaId, boolean isCommander) {}
}
