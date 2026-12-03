package com.okemwa.ticketing_engine.seat;

import com.okemwa.ticketing_engine.seat.dto.CreateSeatsRequest;
import com.okemwa.ticketing_engine.seat.dto.SeatResponse;
import com.okemwa.ticketing_engine.seat.dto.SeatSummaryResponse;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/events/{eventId}")
public class SeatController {

    private final SeatService seatService;

    public SeatController(SeatService seatService) {
        this.seatService = seatService;
    }

    @PostMapping("/seats")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    public ResponseEntity<List<SeatResponse>> createSeats(
            @PathVariable Long eventId,
            @Valid @RequestBody CreateSeatsRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(seatService.createSeatsForEvent(eventId, request, currentUser));
    }

    @GetMapping("/seats")
    public ResponseEntity<List<SeatResponse>> getEventSeats(@PathVariable Long eventId) {
        return ResponseEntity.ok(seatService.getSeatsForEvent(eventId));
    }

    @GetMapping("/seat-summary")
    public ResponseEntity<SeatSummaryResponse> getSeatSummary(@PathVariable Long eventId) {
        return ResponseEntity.ok(seatService.getSeatSummary(eventId));
    }
}
