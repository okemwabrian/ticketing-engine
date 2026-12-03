package com.okemwa.ticketing_engine.announcement;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventAnnouncementRepository extends JpaRepository<EventAnnouncement, Long> {
    List<EventAnnouncement> findByEventIdOrderByCreatedAtDesc(Long eventId);
}
