package com.okemwa.ticketing_engine.event;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventRepository extends JpaRepository<Event, Long> {

    @EntityGraph(attributePaths = {"venue", "organizer"})
    Optional<Event> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"venue", "organizer"})
    Page<Event> findByStatusOrderByIsFlashSaleDescStartTimeAsc(EventStatus status, Pageable pageable);

    @EntityGraph(attributePaths = {"venue", "organizer"})
    List<Event> findByStatusOrderByIsFlashSaleDescStartTimeAsc(EventStatus status);

    @EntityGraph(attributePaths = {"venue", "organizer"})
    List<Event> findByOrganizerIdOrderByCreatedAtDesc(Long organizerId);
}
