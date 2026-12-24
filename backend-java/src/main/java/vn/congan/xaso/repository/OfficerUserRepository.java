package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.OfficerUser;

import java.util.Optional;

public interface OfficerUserRepository extends JpaRepository<OfficerUser, Long> {
    Optional<OfficerUser> findByUsername(String username);
}
