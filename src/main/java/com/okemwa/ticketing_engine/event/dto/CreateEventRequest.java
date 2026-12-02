package com.okemwa.ticketing_engine.event.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public record CreateEventRequest(
        @NotNull Long venueId,
        @NotBlank String title,
        String description,
        @NotNull Instant startTime,
        @NotNull Instant endTime
) {}
