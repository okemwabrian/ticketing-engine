package com.okemwa.ticketing_engine.booking;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"event", "event.venue", "user", "items", "items.seat"})
    Optional<Booking> findWithDetailsById(Long id);

    @EntityGraph(attributePaths = {"event", "event.venue", "user", "items", "items.seat"})
    Optional<Booking> findWithDetailsByIdempotencyKey(String idempotencyKey);

    @EntityGraph(attributePaths = {"event", "event.venue", "user", "items", "items.seat"})
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"items", "items.seat"})
    List<Booking> findByStatusAndExpiresAtBefore(BookingStatus status, Instant now);

    @EntityGraph(attributePaths = {"event", "event.venue", "user", "items", "items.seat"})
    @Query("""
            SELECT b FROM Booking b
            WHERE LOWER(b.user.email) = LOWER(:email)
              AND UPPER(b.referenceCode) = UPPER(:referenceCode)
              AND b.status = com.okemwa.ticketing_engine.booking.BookingStatus.CONFIRMED
            """)
    Optional<Booking> findConfirmedForRecovery(
            @Param("email") String email,
            @Param("referenceCode") String referenceCode
    );

    @EntityGraph(attributePaths = {"event", "event.venue", "user", "items", "items.seat"})
    @Query("""
            SELECT b FROM Booking b
            WHERE UPPER(b.referenceCode) = UPPER(:referenceCode)
              AND b.status = com.okemwa.ticketing_engine.booking.BookingStatus.CONFIRMED
            """)
    Optional<Booking> findConfirmedByReferenceCode(@Param("referenceCode") String referenceCode);

    @EntityGraph(attributePaths = {"event", "user", "items"})
    @Query("""
            SELECT b FROM Booking b
            WHERE b.event.organizer.id = :organizerId
              AND b.status = com.okemwa.ticketing_engine.booking.BookingStatus.CONFIRMED
            ORDER BY b.confirmedAt ASC, b.createdAt ASC
            """)
    List<Booking> findConfirmedByOrganizerId(@Param("organizerId") Long organizerId);

    boolean existsByUserIdAndEventIdAndStatus(Long userId, Long eventId, BookingStatus status);
}
