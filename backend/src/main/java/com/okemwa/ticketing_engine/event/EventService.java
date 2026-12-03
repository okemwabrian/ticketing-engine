package com.okemwa.ticketing_engine.event;

import com.okemwa.ticketing_engine.booking.BookingRepository;
import com.okemwa.ticketing_engine.booking.BookingStatus;
import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.event.dto.CreateEventRequest;
import com.okemwa.ticketing_engine.event.dto.EventResponse;
import com.okemwa.ticketing_engine.event.dto.FlashSaleRequest;
import com.okemwa.ticketing_engine.event.dto.UpdateEventRequest;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import com.okemwa.ticketing_engine.venue.Venue;
import com.okemwa.ticketing_engine.venue.VenueRepository;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Locale;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final VenueRepository venueRepository;
    private final SeatRepository seatRepository;
    private final BookingRepository bookingRepository;

    public EventService(
            EventRepository eventRepository,
            VenueRepository venueRepository,
            SeatRepository seatRepository,
            BookingRepository bookingRepository
    ) {
        this.eventRepository = eventRepository;
        this.venueRepository = venueRepository;
        this.seatRepository = seatRepository;
        this.bookingRepository = bookingRepository;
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
                        ? request.locationType().trim().toUpperCase(Locale.ROOT)
                        : "VENUE"
        );
        event.setCategory(request.category() != null && !request.category().isBlank() ? request.category().trim() : null);
        event.setEventType(
                request.eventType() != null && !request.eventType().isBlank()
                        ? request.eventType().trim().toUpperCase(Locale.ROOT)
                        : "PUBLIC"
        );
        event.setBannerUrl(request.bannerUrl());
        event.setPosterUrl(request.posterUrl());
        event.setThemeColor(
                request.themeColor() != null && !request.themeColor().isBlank()
                        ? request.themeColor().trim()
                        : "#1041F0"
        );
        event.setFlashSale(Boolean.TRUE.equals(request.isFlashSale()));
        event.setFlashSaleLabel(request.flashSaleLabel());
        event.setStreamUrl(request.streamUrl());
        event.setStreamPlatform(
                request.streamPlatform() != null && !request.streamPlatform().isBlank()
                        ? request.streamPlatform().trim().toUpperCase(Locale.ROOT)
                        : null
        );
        boolean liveStream = Boolean.TRUE.equals(request.hasLiveStream())
                || (request.streamUrl() != null && !request.streamUrl().isBlank())
                || "ONLINE".equalsIgnoreCase(event.getLocationType())
                || "HYBRID".equalsIgnoreCase(event.getLocationType());
        event.setHasLiveStream(liveStream);
        event.setStatus(EventStatus.SCHEDULED);
        return EventResponse.from(eventRepository.save(event), List.of(), true);
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse updateEvent(Long eventId, UpdateEventRequest request, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        verifyOwnership(event, currentUser);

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
            event.setLocationType(request.locationType().trim().toUpperCase(Locale.ROOT));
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
            event.setEventType(request.eventType().trim().toUpperCase(Locale.ROOT));
        }
        if (request.bannerUrl() != null) {
            event.setBannerUrl(request.bannerUrl().isBlank() ? null : request.bannerUrl().trim());
        }
        if (request.posterUrl() != null) {
            event.setPosterUrl(request.posterUrl().isBlank() ? null : request.posterUrl().trim());
        }
        if (request.themeColor() != null && !request.themeColor().isBlank()) {
            event.setThemeColor(request.themeColor().trim());
        }
        if (request.isFlashSale() != null) {
            event.setFlashSale(request.isFlashSale());
        }
        if (request.flashSaleLabel() != null) {
            event.setFlashSaleLabel(request.flashSaleLabel().isBlank() ? null : request.flashSaleLabel().trim());
        }
        if (request.streamUrl() != null) {
            event.setStreamUrl(request.streamUrl().isBlank() ? null : request.streamUrl().trim());
        }
        if (request.streamPlatform() != null) {
            event.setStreamPlatform(
                    request.streamPlatform().isBlank() ? null : request.streamPlatform().trim().toUpperCase(Locale.ROOT)
            );
        }
        if (request.hasLiveStream() != null) {
            event.setHasLiveStream(request.hasLiveStream());
        } else if (event.getStreamUrl() != null && !event.getStreamUrl().isBlank()) {
            event.setHasLiveStream(true);
        }

        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        return EventResponse.from(eventRepository.saveAndFlush(event), seats, true);
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse toggleFlashSale(Long eventId, FlashSaleRequest request, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        verifyOwnership(event, currentUser);

        boolean nextState = request.isFlashSale() != null ? request.isFlashSale() : !event.isFlashSale();
        event.setFlashSale(nextState);
        if (request.flashSaleLabel() != null) {
            event.setFlashSaleLabel(request.flashSaleLabel().isBlank() ? null : request.flashSaleLabel().trim());
        } else if (nextState && (event.getFlashSaleLabel() == null || event.getFlashSaleLabel().isBlank())) {
            event.setFlashSaleLabel("FLASH SALE • LIMITED TIME");
        }

        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        return EventResponse.from(eventRepository.saveAndFlush(event), seats, true);
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public EventResponse publishEvent(Long eventId, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        verifyOwnership(event, currentUser);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new IllegalArgumentException("Cancelled events cannot be published");
        }
        event.setStatus(EventStatus.PUBLISHED);
        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        return EventResponse.from(event, seats, true);
    }

    @Transactional(readOnly = true)
    public EventResponse getEventById(Long eventId, User currentUser) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        boolean includeStreamUrl = canAccessStreamUrl(event, currentUser);
        return EventResponse.from(event, seats, includeStreamUrl);
    }

    @Transactional(readOnly = true)
    public Page<EventResponse> getPublishedEvents(
            String q,
            String category,
            String timeFilter,
            String priceFilter,
            Boolean hasLiveStream,
            Boolean flashSaleOnly,
            int page,
            int size
    ) {
        if (page < 0 || size < 1 || size > 100) {
            throw new IllegalArgumentException("page must be non-negative and size must be between 1 and 100");
        }

        boolean hasFilters = (q != null && !q.isBlank())
                || (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category))
                || (timeFilter != null && !timeFilter.isBlank() && !"ALL".equalsIgnoreCase(timeFilter))
                || (priceFilter != null && !priceFilter.isBlank() && !"ANY".equalsIgnoreCase(priceFilter))
                || Boolean.TRUE.equals(hasLiveStream)
                || Boolean.TRUE.equals(flashSaleOnly);

        if (!hasFilters) {
            return eventRepository.findByStatusOrderByIsFlashSaleDescStartTimeAsc(
                            EventStatus.PUBLISHED,
                            PageRequest.of(page, size)
                    )
                    .map(ev -> EventResponse.from(
                            ev,
                            seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(ev.getId()),
                            false
                    ));
        }

        List<Event> allPublished = eventRepository.findByStatusOrderByIsFlashSaleDescStartTimeAsc(EventStatus.PUBLISHED);
        String keyword = q != null ? q.trim().toLowerCase(Locale.ROOT) : "";
        String catFilter = category != null ? category.trim().toLowerCase(Locale.ROOT) : "";
        Instant now = Instant.now();

        List<EventResponse> filtered = allPublished.stream()
                .map(ev -> EventResponse.from(
                        ev,
                        seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(ev.getId()),
                        false
                ))
                .filter(res -> {
                    if (Boolean.TRUE.equals(flashSaleOnly) && !res.isFlashSale()) {
                        return false;
                    }
                    if (Boolean.TRUE.equals(hasLiveStream) && !res.hasLiveStream()) {
                        return false;
                    }
                    if (!catFilter.isEmpty() && !"all".equals(catFilter) && !"all categories".equals(catFilter)) {
                        String evCat = res.category() != null ? res.category().toLowerCase(Locale.ROOT) : "";
                        if (!evCat.contains(catFilter)) return false;
                    }
                    if (!keyword.isEmpty()) {
                        String haystack = String.join(" ",
                                res.title() != null ? res.title() : "",
                                res.description() != null ? res.description() : "",
                                res.category() != null ? res.category() : "",
                                res.venueName() != null ? res.venueName() : "",
                                res.venueCity() != null ? res.venueCity() : ""
                        ).toLowerCase(Locale.ROOT);
                        if (!haystack.contains(keyword)) return false;
                    }
                    if (!matchesTimeFilter(res.startTime(), timeFilter, now)) {
                        return false;
                    }
                    if (!matchesPriceFilter(res.minPrice(), priceFilter)) {
                        return false;
                    }
                    return true;
                })
                .toList();

        int fromIndex = Math.min(page * size, filtered.size());
        int toIndex = Math.min(fromIndex + size, filtered.size());
        return new PageImpl<>(filtered.subList(fromIndex, toIndex), PageRequest.of(page, size), filtered.size());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getOrganizerEvents(User currentUser) {
        return eventRepository.findByOrganizerIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(ev -> EventResponse.from(
                        ev,
                        seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(ev.getId()),
                        true
                ))
                .toList();
    }

    private void verifyOwnership(Event event, User currentUser) {
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You do not own this event");
        }
    }

    private boolean canAccessStreamUrl(Event event, User currentUser) {
        if (currentUser == null) return false;
        if (currentUser.getRole() == Role.ADMIN || event.getOrganizer().getId().equals(currentUser.getId())) {
            return true;
        }
        return bookingRepository.existsByUserIdAndEventIdAndStatus(
                currentUser.getId(),
                event.getId(),
                BookingStatus.CONFIRMED
        );
    }

    private boolean matchesTimeFilter(Instant startTime, String timeFilter, Instant now) {
        if (timeFilter == null || timeFilter.isBlank() || "ALL".equalsIgnoreCase(timeFilter)) {
            return true;
        }
        if (startTime == null) return false;
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        return switch (timeFilter.trim().toUpperCase(Locale.ROOT)) {
            case "TONIGHT" -> {
                Instant endOfDay = today.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
                yield !startTime.isBefore(now.minus(2, ChronoUnit.HOURS)) && startTime.isBefore(endOfDay);
            }
            case "WEEKEND" -> {
                LocalDate friday = today.with(TemporalAdjusters.nextOrSame(DayOfWeek.FRIDAY));
                LocalDate monday = friday.plusDays(3);
                yield !startTime.isBefore(friday.atStartOfDay().toInstant(ZoneOffset.UTC))
                        && startTime.isBefore(monday.atStartOfDay().toInstant(ZoneOffset.UTC));
            }
            case "NEXT_30_DAYS" -> !startTime.isBefore(now) && startTime.isBefore(now.plus(30, ChronoUnit.DAYS));
            default -> true;
        };
    }

    private boolean matchesPriceFilter(BigDecimal minPrice, String priceFilter) {
        if (priceFilter == null || priceFilter.isBlank() || "ANY".equalsIgnoreCase(priceFilter)) {
            return true;
        }
        if (minPrice == null) return "FREE".equalsIgnoreCase(priceFilter);
        return switch (priceFilter.trim().toUpperCase(Locale.ROOT)) {
            case "FREE" -> minPrice.compareTo(BigDecimal.ZERO) == 0;
            case "UNDER_2000" -> minPrice.compareTo(BigDecimal.valueOf(2000)) < 0;
            case "2000_TO_5000" -> minPrice.compareTo(BigDecimal.valueOf(2000)) >= 0
                    && minPrice.compareTo(BigDecimal.valueOf(5000)) <= 0;
            case "OVER_5000" -> minPrice.compareTo(BigDecimal.valueOf(5000)) > 0;
            default -> true;
        };
    }
}
