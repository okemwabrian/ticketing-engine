package com.okemwa.ticketing_engine.event;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.event.dto.CreateEventRequest;
import com.okemwa.ticketing_engine.event.dto.EventResponse;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import com.okemwa.ticketing_engine.venue.Venue;
import com.okemwa.ticketing_engine.venue.VenueRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;

    public EventService(EventRepository eventRepository, VenueRepository venueRepository) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
    }

    @Transactional
    public EventResponse createEvent(CreateEventRequest request, User currentUser) {
        if (!request.endTime().isAfter(request.startTime())) {
            throw new IllegalArgumentException("endTime must be after startTime");
        }

        Venue venue = venueRepository.findById(request.venueId())
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found with id: " + request.venueId()));

        Event event = new Event();
        event.setVenue(venue);
        event.setOrganizer(currentUser);
        event.setTitle(request.title().trim());
        event.setDescription(request.description());
        event.setStartTime(request.startTime());
        event.setEndTime(request.endTime());
        event.setStatus(EventStatus.SCHEDULED);
        return EventResponse.from(eventRepository.save(event));
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse publishEvent(Long eventId, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new org.springframework.security.access.AccessDeniedException("You do not own this event");
        }
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new IllegalArgumentException("Cancelled events cannot be published");
        }
        event.setStatus(EventStatus.PUBLISHED);
        return EventResponse.from(event);
    }

    @Transactional(readOnly = true)
    @Cacheable(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse getEventById(Long eventId) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        return EventResponse.from(event);
    }

    @Transactional(readOnly = true)
    public Page<EventResponse> getPublishedEvents(int page, int size) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("page must be non-negative and size must be between 1 and 100");
        }
        return eventRepository.findByStatusOrderByStartTimeAsc(
                        EventStatus.PUBLISHED,
                        PageRequest.of(page, size)
                )
                .map(EventResponse::from);
    }
}
