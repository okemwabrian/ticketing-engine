package com.okemwa.ticketing_engine.booking.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.util.List;

public record HoldSeatsRequest(
        @NotNull(message = "Event ID is required") @Positive Long eventId,
        @NotEmpty(message = "At least one seat ID must be selected") List<@NotNull @Positive Long> seatIds
) {}
