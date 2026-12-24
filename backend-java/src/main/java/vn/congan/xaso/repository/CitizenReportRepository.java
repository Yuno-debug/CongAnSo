package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.CitizenReport;

import java.util.List;
import java.util.Optional;

public interface CitizenReportRepository extends JpaRepository<CitizenReport, Long> {
    Optional<CitizenReport> findByTrackingCode(String trackingCode);
    List<CitizenReport> findAllByOrderByCreatedAtDesc();
    List<CitizenReport> findByAreaIdOrderByCreatedAtDesc(Long areaId);
}
