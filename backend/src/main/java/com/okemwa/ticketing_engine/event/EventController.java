package com.okemwa.ticketing_engine.event;

import com.okemwa.ticketing_engine.event.dto.CreateEventRequest;
import com.okemwa.ticketing_engine.event.dto.EventResponse;
import com.okemwa.ticketing_engine.event.dto.FlashSaleRequest;
import com.okemwa.ticketing_engine.event.dto.UpdateEventRequest;
import com.okemwa.ticketing_engine.organizer.OrganizerProfileService;
import com.okemwa.ticketing_engine.organizer.dto.PublicOrganizerResponse;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/events")
public class EventController {

    private final EventService eventService;
    private final OrganizerProfileService organizerProfileService;

    public EventController(EventService eventService, OrganizerProfileService organizerProfileService) {
        this.eventService = eventService;
        this.organizerProfileService = organizerProfileService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<EventResponse> createEvent(
            @Valid @RequestBody CreateEventRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(eventService.createEvent(request, currentUser));
    }

    @PutMapping("/{eventId}")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<EventResponse> updateEvent(
            @PathVariable Long eventId,
            @Valid @RequestBody UpdateEventRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(eventService.updateEvent(eventId, request, currentUser));
    }

    @PatchMapping("/{eventId}/flash-sale")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<EventResponse> toggleFlashSale(
            @PathVariable Long eventId,
            @RequestBody FlashSaleRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(eventService.toggleFlashSale(eventId, request, currentUser));
    }

    @PatchMapping("/{eventId}/publish")
    @PutMapping("/{eventId}/publish")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<EventResponse> publishEvent(
            @PathVariable Long eventId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(eventService.publishEvent(eventId, currentUser));
    }

    @GetMapping("/organizer")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<List<EventResponse>> getOrganizerEvents(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(eventService.getOrganizerEvents(currentUser));
    }

    @GetMapping("/{eventId}/organizer")
    public ResponseEntity<PublicOrganizerResponse> getEventOrganizer(@PathVariable Long eventId) {
        return ResponseEntity.ok(organizerProfileService.getPublicOrganizerForEvent(eventId));
    }

    @GetMapping("/{eventId}")
    public ResponseEntity<EventResponse> getEventById(
            @PathVariable Long eventId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(eventService.getEventById(eventId, currentUser));
    }

    @GetMapping({"", "/search"})
    public ResponseEntity<Page<EventResponse>> getPublishedEvents(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String timeFilter,
            @RequestParam(required = false) String priceFilter,
            @RequestParam(required = false) Boolean hasLiveStream,
            @RequestParam(required = false) Boolean flashSaleOnly,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(
                eventService.getPublishedEvents(q, category, timeFilter, priceFilter, hasLiveStream, flashSaleOnly, page, size)
        );
    }
}
