package com.okemwa.ticketing_engine.venue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

public record CreateVenueRequest(
        @NotBlank String name,
        String address,
        String city,
        String country,
        @Positive Integer capacity
) {}
