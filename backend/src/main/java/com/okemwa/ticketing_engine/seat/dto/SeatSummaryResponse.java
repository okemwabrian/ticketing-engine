package com.okemwa.ticketing_engine.seat.dto;

import java.math.BigDecimal;
import java.util.List;

public record SeatSummaryResponse(
        Long eventId,
        int totalSeats,
        int availableSeats,
        int heldSeats,
        int bookedSeats,
        List<TierSummary> tiers
) {
    public record TierSummary(
            String section,
            int total,
            int available,
            int held,
            int booked,
            BigDecimal minPrice,
            BigDecimal maxPrice
    ) {}
}
