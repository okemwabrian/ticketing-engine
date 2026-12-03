package com.okemwa.ticketing_engine.seat;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SeatRepository extends JpaRepository<Seat, Long> {
    List<Seat> findByEventIdOrderByRowLabelAscSeatNumberAsc(Long eventId);
    List<Seat> findByEventIdAndIdIn(Long eventId, List<Long> ids);
    boolean existsByEventIdAndRowLabelAndSeatNumberIn(Long eventId, String rowLabel, List<String> seatNumbers);
}
