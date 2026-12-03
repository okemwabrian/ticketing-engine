package com.okemwa.ticketing_engine.event.dto;

import java.time.Instant;

public record UpdateEventRequest(
        String title,
        String description,
        Long venueId,
        String locationType,
        Instant startTime,
        Instant endTime,
        Instant eventDate,
        Instant endDate,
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
