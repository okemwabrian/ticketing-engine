package com.okemwa.ticketing_engine.event.dto;

import com.okemwa.ticketing_engine.event.Event;
import java.time.Instant;

public record EventResponse(
        Long id,
        Long venueId,
        String title,
        String description,
        Instant startTime,
        Instant endTime,
        String status
) {
    public static EventResponse from(Event event) {
        return new EventResponse(
                event.getId(),
                event.getVenue().getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartTime(),
                event.getEndTime(),
                event.getStatus().name()
        );
    }
}
