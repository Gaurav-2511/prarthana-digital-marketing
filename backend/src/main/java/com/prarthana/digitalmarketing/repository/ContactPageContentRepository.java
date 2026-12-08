package com.prarthana.digitalmarketing.repository;

import com.prarthana.digitalmarketing.entity.ContactPageContent;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ContactPageContentRepository extends JpaRepository<ContactPageContent, Long> {
    Optional<ContactPageContent> findByPageKey(String pageKey);
    boolean existsByPageKey(String pageKey);
}
