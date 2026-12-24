package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.FieldLog;

import java.util.List;

public interface FieldLogRepository extends JpaRepository<FieldLog, Long> {
    List<FieldLog> findAllByOrderByCreatedAtDesc();
    List<FieldLog> findByAreaIdOrderByCreatedAtDesc(Long areaId);
}
