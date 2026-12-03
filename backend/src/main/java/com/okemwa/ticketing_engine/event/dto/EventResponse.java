package com.okemwa.ticketing_engine.event.dto;

import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import java.time.Instant;
import java.util.List;

public record EventResponse(
        Long id,
        Long venueId,
        String venueName,
        String venueCity,
        String venueAddress,
        String title,
        String description,
        Instant startTime,
        Instant endTime,
        Instant eventDate,
        Instant endDate,
        String status,
        String locationType,
        String category,
        String eventType,
        String bannerUrl,
        String themeColor,
        int totalSeats,
        int availableSeats,
        int heldSeats,
        int bookedSeats
) {
    public static EventResponse from(Event event) {
        return from(event, List.of());
    }

    public static EventResponse from(Event event, List<Seat> seats) {
        Instant now = Instant.now();
        int total = 0;
        int available = 0;
        int held = 0;
        int booked = 0;

        if (seats != null) {
            for (Seat s : seats) {
                total++;
                SeatStatus effective = s.getStatus();
                if (effective == SeatStatus.HELD && s.getHeldUntil() != null && s.getHeldUntil().isBefore(now)) {
                    effective = SeatStatus.AVAILABLE;
                }
                if (effective == SeatStatus.AVAILABLE) available++;
                else if (effective == SeatStatus.HELD) held++;
                else booked++;
            }
        }

        return new EventResponse(
                event.getId(),
                event.getVenue().getId(),
                event.getVenue().getName(),
                event.getVenue().getCity(),
                event.getVenue().getAddress(),
                event.getTitle(),
                event.getDescription(),
                event.getStartTime(),
                event.getEndTime(),
                event.getStartTime(),
                event.getEndDate() != null ? event.getEndDate() : event.getEndTime(),
                event.getStatus().name(),
                event.getLocationType() != null ? event.getLocationType() : "VENUE",
                event.getCategory(),
                event.getEventType() != null ? event.getEventType() : "PUBLIC",
                event.getBannerUrl(),
                event.getThemeColor() != null ? event.getThemeColor() : "#1041F0",
                total,
                available,
                held,
                booked
        );
    }
}
