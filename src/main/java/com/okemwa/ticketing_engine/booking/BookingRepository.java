package com.okemwa.ticketing_engine.booking;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"event", "items", "items.seat"})
    Optional<Booking> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"event", "items", "items.seat"})
    Optional<Booking> findWithDetailsByIdempotencyKey(String idempotencyKey);

    @EntityGraph(attributePaths = {"event", "items", "items.seat"})
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);
}
