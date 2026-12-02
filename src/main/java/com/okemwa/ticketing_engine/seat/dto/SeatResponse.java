package com.okemwa.ticketing_engine.seat.dto;

import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import java.math.BigDecimal;
import java.time.Instant;

public record SeatResponse(
        Long id,
        String rowLabel,
        String seatNumber,
        String seatType,
        BigDecimal price,
        String status
) {
    public static SeatResponse from(Seat seat) {
        SeatStatus effectiveStatus = seat.getStatus();
        if (effectiveStatus == SeatStatus.HELD
                && seat.getHeldUntil() != null
                && seat.getHeldUntil().isBefore(Instant.now())) {
            effectiveStatus = SeatStatus.AVAILABLE;
        }
        return new SeatResponse(
                seat.getId(),
                seat.getRowLabel(),
                seat.getSeatNumber(),
                seat.getSeatType().name(),
                seat.getPrice(),
                effectiveStatus.name()
        );
    }
}
