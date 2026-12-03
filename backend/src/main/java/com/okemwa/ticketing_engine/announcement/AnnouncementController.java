package com.okemwa.ticketing_engine.announcement;

import com.okemwa.ticketing_engine.announcement.dto.AnnouncementResponse;
import com.okemwa.ticketing_engine.announcement.dto.CreateAnnouncementRequest;
import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AnnouncementController {

    private final EventAnnouncementRepository announcementRepository;
    private final EventRepository eventRepository;

    public AnnouncementController(
            EventAnnouncementRepository announcementRepository,
            EventRepository eventRepository
    ) {
        this.announcementRepository = announcementRepository;
        this.eventRepository = eventRepository;
    }

    @PostMapping("/organizer/events/{eventId}/announcements")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    @Transactional
    public ResponseEntity<AnnouncementResponse> createAnnouncement(
            @PathVariable Long eventId,
            @Valid @RequestBody CreateAnnouncementRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You do not own this event");
        }

        EventAnnouncement announcement = new EventAnnouncement();
        announcement.setEvent(event);
        announcement.setTitle(request.title().trim());
        announcement.setMessage(request.message().trim());
        announcement.setTargetSection(
                request.targetSection() != null && !request.targetSection().isBlank()
                        ? request.targetSection().trim().toUpperCase()
                        : "ALL"
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AnnouncementResponse.from(announcementRepository.save(announcement)));
    }

    @GetMapping("/events/{eventId}/announcements")
    @Transactional(readOnly = true)
    public ResponseEntity<List<AnnouncementResponse>> getEventAnnouncements(@PathVariable Long eventId) {
        List<AnnouncementResponse> list = announcementRepository.findByEventIdOrderByCreatedAtDesc(eventId)
                .stream()
                .map(AnnouncementResponse::from)
                .toList();
        return ResponseEntity.ok(list);
    }
}
