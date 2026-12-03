package com.okemwa.ticketing_engine.event;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.event.dto.CreateEventRequest;
import com.okemwa.ticketing_engine.event.dto.EventResponse;
import com.okemwa.ticketing_engine.event.dto.UpdateEventRequest;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import com.okemwa.ticketing_engine.venue.Venue;
import com.okemwa.ticketing_engine.venue.VenueRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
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
    private final SeatRepository seatRepository;

    public EventService(EventRepository eventRepository, VenueRepository venueRepository, SeatRepository seatRepository) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
        this.seatRepository = seatRepository;
    }

    @Transactional
    public EventResponse createEvent(CreateEventRequest request, User currentUser) {
        Instant resolvedStart = request.startTime() != null ? request.startTime() : request.eventDate();
        if (resolvedStart == null) {
            throw new IllegalArgumentException("startTime or eventDate is required");
        }
        Instant resolvedEnd = request.endTime() != null
                ? request.endTime()
                : (request.endDate() != null ? request.endDate() : resolvedStart.plus(3, ChronoUnit.HOURS));

        if (!resolvedEnd.isAfter(resolvedStart)) {
            throw new IllegalArgumentException("endTime must be after startTime");
        }

        Venue venue = venueRepository.findById(request.venueId())
                .orElseThrow(() -> new ResourceNotFoundException("Venue not found with id: " + request.venueId()));

        Event event = new Event();
        event.setVenue(venue);
        event.setOrganizer(currentUser);
        event.setTitle(request.title().trim());
        event.setDescription(request.description());
        event.setStartTime(resolvedStart);
        event.setEndTime(resolvedEnd);
        event.setEndDate(request.endDate() != null ? request.endDate() : resolvedEnd);
        event.setLocationType(
                request.locationType() != null && !request.locationType().isBlank()
                        ? request.locationType().trim().toUpperCase()
                        : "VENUE"
        );
        event.setCategory(request.category() != null && !request.category().isBlank() ? request.category().trim() : null);
        event.setEventType(
                request.eventType() != null && !request.eventType().isBlank()
                        ? request.eventType().trim().toUpperCase()
                        : "PUBLIC"
        );
        event.setBannerUrl(request.bannerUrl());
        event.setThemeColor(
                request.themeColor() != null && !request.themeColor().isBlank()
                        ? request.themeColor().trim()
                        : "#1041F0"
        );
        event.setStatus(EventStatus.SCHEDULED);
        return EventResponse.from(eventRepository.save(event));
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse updateEvent(Long eventId, UpdateEventRequest request, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new org.springframework.security.access.AccessDeniedException("You do not own this event");
        }

        if (request.title() != null && !request.title().isBlank()) {
            event.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            event.setDescription(request.description());
        }
        if (request.venueId() != null) {
            Venue venue = venueRepository.findById(request.venueId())
                    .orElseThrow(() -> new ResourceNotFoundException("Venue not found with id: " + request.venueId()));
            event.setVenue(venue);
        }
        if (request.locationType() != null && !request.locationType().isBlank()) {
            event.setLocationType(request.locationType().trim().toUpperCase());
        }
        Instant resolvedStart = request.startTime() != null ? request.startTime() : request.eventDate();
        if (resolvedStart != null) {
            event.setStartTime(resolvedStart);
        }
        Instant resolvedEnd = request.endTime() != null ? request.endTime() : request.endDate();
        if (resolvedEnd != null) {
            if (!resolvedEnd.isAfter(event.getStartTime())) {
                throw new IllegalArgumentException("endTime must be after startTime");
            }
            event.setEndTime(resolvedEnd);
            event.setEndDate(resolvedEnd);
        }
        if (request.category() != null) {
            event.setCategory(request.category().isBlank() ? null : request.category().trim());
        }
        if (request.eventType() != null && !request.eventType().isBlank()) {
            event.setEventType(request.eventType().trim().toUpperCase());
        }
        if (request.bannerUrl() != null) {
            event.setBannerUrl(request.bannerUrl().isBlank() ? null : request.bannerUrl().trim());
        }
        if (request.themeColor() != null && !request.themeColor().isBlank()) {
            event.setThemeColor(request.themeColor().trim());
        }

        return EventResponse.from(eventRepository.saveAndFlush(event));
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
        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        return EventResponse.from(event, seats);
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
                .map(ev -> EventResponse.from(ev, seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(ev.getId())));
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getOrganizerEvents(User currentUser) {
        return eventRepository.findByOrganizerIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(ev -> EventResponse.from(ev, seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(ev.getId())))
                .toList();
    }
}
