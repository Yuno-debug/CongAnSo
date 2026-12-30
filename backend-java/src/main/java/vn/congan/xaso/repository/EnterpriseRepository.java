package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.Enterprise;

import java.util.List;

public interface EnterpriseRepository extends JpaRepository<Enterprise, Long> {
    List<Enterprise> findAllByOrderByZoneCodeAscNameAsc();
}
