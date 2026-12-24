package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.BlockedIp;

import java.util.Optional;

public interface BlockedIpRepository extends JpaRepository<BlockedIp, Long> {
    boolean existsByIpAddress(String ipAddress);
    Optional<BlockedIp> findByIpAddress(String ipAddress);
}
