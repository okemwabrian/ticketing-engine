package com.okemwa.ticketing_engine.discount;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.discount.dto.CreateDiscountRequest;
import com.okemwa.ticketing_engine.discount.dto.DiscountResponse;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Locale;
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
public class DiscountController {

    private final EventDiscountRepository discountRepository;
    private final EventRepository eventRepository;

    public DiscountController(EventDiscountRepository discountRepository, EventRepository eventRepository) {
        this.discountRepository = discountRepository;
        this.eventRepository = eventRepository;
    }

    @PostMapping("/organizer/events/{eventId}/discounts")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    @Transactional
    public ResponseEntity<DiscountResponse> createDiscount(
            @PathVariable Long eventId,
            @Valid @RequestBody CreateDiscountRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));
        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You do not own this event");
        }

        String normalizedCode = request.code().trim().toUpperCase(Locale.ROOT);
        EventDiscount discount = new EventDiscount();
        discount.setEvent(event);
        discount.setCode(normalizedCode);
        discount.setDiscountPercent(request.discountPercent());
        discount.setMaxUses(request.maxUses() != null ? request.maxUses() : 100);
        discount.setActive(true);
        discount.setUsedCount(0);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(DiscountResponse.from(discountRepository.save(discount)));
    }

    @GetMapping("/events/{eventId}/discounts")
    @Transactional(readOnly = true)
    public ResponseEntity<List<DiscountResponse>> getActiveDiscounts(@PathVariable Long eventId) {
        List<DiscountResponse> list = discountRepository.findByEventIdAndActiveTrueOrderByCreatedAtDesc(eventId)
                .stream()
                .map(DiscountResponse::from)
                .toList();
        return ResponseEntity.ok(list);
    }
}
