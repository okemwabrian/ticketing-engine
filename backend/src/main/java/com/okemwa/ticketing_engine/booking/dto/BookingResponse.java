package com.okemwa.ticketing_engine.booking.dto;

import com.okemwa.ticketing_engine.announcement.dto.AnnouncementResponse;
import com.okemwa.ticketing_engine.booking.Booking;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record BookingResponse(
        Long bookingId,
        String referenceCode,
        String ticketCode,
        Long eventId,
        String eventTitle,
        Instant eventDate,
        String venueName,
        String venueCity,
        String attendeeName,
        String attendeeEmail,
        String status,
        BigDecimal originalAmount,
        String discountCode,
        BigDecimal discountAmount,
        BigDecimal totalAmount,
        String currency,
        Instant expiresAt,
        Instant confirmedAt,
        List<BookedSeatItem> seats,
        List<AnnouncementResponse> announcements
) {
    public record BookedSeatItem(
            Long seatId,
            String rowLabel,
            String seatNumber,
            String seatType,
            BigDecimal price
    ) {}

    public static BookingResponse from(Booking booking) {
        return from(booking, List.of());
    }

    public static BookingResponse from(Booking booking, List<AnnouncementResponse> announcements) {
        List<BookedSeatItem> seatItems = booking.getItems().stream()
                .map(item -> new BookedSeatItem(
                        item.getSeat().getId(),
                        item.getSeat().getRowLabel(),
                        item.getSeat().getSeatNumber(),
                        item.getSeat().getSeatType().name(),
                        item.getUnitPrice()
                ))
                .toList();

        var event = booking.getEvent();
        var venue = event.getVenue();
        var user = booking.getUser();
        BigDecimal orig = booking.getOriginalAmount() != null ? booking.getOriginalAmount() : booking.getTotalAmount();
        BigDecimal disc = booking.getDiscountAmount() != null ? booking.getDiscountAmount() : BigDecimal.ZERO;

        return new BookingResponse(
                booking.getId(),
                booking.getReferenceCode(),
                booking.getTicketCode(),
                event.getId(),
                event.getTitle(),
                event.getStartTime(),
                venue != null ? venue.getName() : null,
                venue != null ? venue.getCity() : null,
                user != null ? user.getFullName() : null,
                user != null ? user.getEmail() : null,
                booking.getStatus().name(),
                orig,
                booking.getDiscountCode(),
                disc,
                booking.getTotalAmount(),
                "KES",
                booking.getExpiresAt(),
                booking.getConfirmedAt(),
                seatItems,
                announcements != null ? announcements : List.of()
        );
    }
}
