package com.okemwa.ticketing_engine.venue;

import com.okemwa.ticketing_engine.venue.dto.CreateVenueRequest;
import com.okemwa.ticketing_engine.venue.dto.VenueResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VenueService {

    private final VenueRepository venueRepository;

    public VenueService(VenueRepository venueRepository) {
        this.venueRepository = venueRepository;
    }

    @Transactional
    public VenueResponse createVenue(CreateVenueRequest request) {
        Venue venue = new Venue();
        venue.setName(request.name().trim());
        venue.setAddress(request.address());
        venue.setCity(request.city());
        venue.setCountry(request.country());
        venue.setCapacity(request.capacity());
        return VenueResponse.from(venueRepository.save(venue));
    }
}
