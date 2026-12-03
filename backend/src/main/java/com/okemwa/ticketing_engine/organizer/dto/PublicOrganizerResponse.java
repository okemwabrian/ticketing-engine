package com.okemwa.ticketing_engine.organizer.dto;

public record PublicOrganizerResponse(
        String organizationName,
        String sellerType,
        String logoUrl,
        String shortBio,
        String location,
        String country,
        boolean verified
) {}
