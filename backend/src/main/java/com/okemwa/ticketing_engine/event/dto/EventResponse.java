package com.okemwa.ticketing_engine.event.dto;

import com.okemwa.ticketing_engine.event.Event;
import java.time.Instant;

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
        String themeColor
) {
    public static EventResponse from(Event event) {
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
                event.getThemeColor() != null ? event.getThemeColor() : "#1041F0"
        );
    }
}
