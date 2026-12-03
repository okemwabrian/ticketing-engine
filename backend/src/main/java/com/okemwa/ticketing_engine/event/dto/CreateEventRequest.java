package com.okemwa.ticketing_engine.event.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public record CreateEventRequest(
        @NotNull Long venueId,
        @NotBlank String title,
        String description,
        Instant startTime,
        Instant endTime,
        Instant eventDate,
        Instant endDate,
        String locationType,
        String category,
        String eventType,
        String bannerUrl,
        String posterUrl,
        String themeColor,
        Boolean isFlashSale,
        String flashSaleLabel,
        String streamUrl,
        String streamPlatform,
        Boolean hasLiveStream
) {}
