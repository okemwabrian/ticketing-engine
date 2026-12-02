package com.okemwa.ticketing_engine.booking.dto;

import com.okemwa.ticketing_engine.booking.Booking;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BookingResponse(
        Long bookingId,
        Long eventId,
        String eventTitle,
        String status,
        BigDecimal totalAmount,
        Instant expiresAt,
        List<BookedSeatItem> seats
) {
    public record BookedSeatItem(
            Long seatId,
            String rowLabel,
            String seatNumber,
            String seatType,
            BigDecimal price
    ) {}

    public static BookingResponse from(Booking booking) {
        List<BookedSeatItem> seatItems = booking.getItems().stream()
                .map(item -> new BookedSeatItem(
                        item.getSeat().getId(),
                        item.getSeat().getRowLabel(),
                        item.getSeat().getSeatNumber(),
                        item.getSeat().getSeatType().name(),
                        item.getUnitPrice()
                ))
                .toList();
        return new BookingResponse(
                booking.getId(),
                booking.getEvent().getId(),
                booking.getEvent().getTitle(),
                booking.getStatus().name(),
                booking.getTotalAmount(),
                booking.getExpiresAt(),
                seatItems
        );
    }
}
