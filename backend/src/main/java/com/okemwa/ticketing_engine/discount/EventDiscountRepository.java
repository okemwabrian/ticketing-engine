package com.okemwa.ticketing_engine.discount;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EventDiscountRepository extends JpaRepository<EventDiscount, Long> {
    List<EventDiscount> findByEventIdAndActiveTrueOrderByCreatedAtDesc(Long eventId);
    Optional<EventDiscount> findByEventIdAndCodeIgnoreCaseAndActiveTrue(Long eventId, String code);
}
