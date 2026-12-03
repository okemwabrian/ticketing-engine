package com.okemwa.ticketing_engine.venue;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.venue.dto.CreateVenueRequest;
import com.okemwa.ticketing_engine.venue.dto.VenueResponse;
import java.util.List;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VenueService {

    private final VenueRepository venueRepository;

    public VenueService(VenueRepository venueRepository) {
        this.venueRepository = venueRepository;
    }

    @Transactional
    @CacheEvict(value = CacheConfig.VENUES_CACHE, allEntries = true)
    public VenueResponse createVenue(CreateVenueRequest request) {
        Venue venue = new Venue();
        venue.setName(request.name().trim());
        venue.setAddress(request.address());
        venue.setCity(request.city());
        venue.setCountry(request.country());
        venue.setCapacity(request.capacity());
        return VenueResponse.from(venueRepository.save(venue));
    }

    @Transactional(readOnly = true)
    @Cacheable(value = CacheConfig.VENUES_CACHE, key = "'all'")
    public List<VenueResponse> getAllVenues() {
        return venueRepository.findAll(Sort.by(Sort.Direction.ASC, "name")).stream()
                .map(VenueResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    @Cacheable(value = CacheConfig.VENUES_CACHE, key = "#venueId")
    public VenueResponse getVenueById(Long venueId) {
        Venue venue = venueRepository.findById(venueId)
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found with id: " + venueId));
        return VenueResponse.from(venue);
    }
}
