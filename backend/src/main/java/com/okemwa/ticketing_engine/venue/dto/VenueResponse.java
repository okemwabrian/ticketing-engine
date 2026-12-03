package com.okemwa.ticketing_engine.venue.dto;

import com.okemwa.ticketing_engine.venue.Venue;

public record VenueResponse(Long id, String name, String address, String city, String country, Integer capacity) {
    public static VenueResponse from(Venue venue) {
        return new VenueResponse(
                venue.getId(),
                venue.getName(),
                venue.getAddress(),
                venue.getCity(),
                venue.getCountry(),
                venue.getCapacity()
        );
    }
}
