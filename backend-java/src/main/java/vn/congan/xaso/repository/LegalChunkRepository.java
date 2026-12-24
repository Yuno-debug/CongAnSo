package vn.congan.xaso.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.congan.xaso.entity.LegalChunk;

import java.util.List;

public interface LegalChunkRepository extends JpaRepository<LegalChunk, Long> {
    List<LegalChunk> findByAudienceIn(List<LegalChunk.Audience> audiences);
}
