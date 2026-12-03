package com.okemwa.ticketing_engine.booking;

import com.okemwa.ticketing_engine.booking.dto.BookingResponse;
import com.okemwa.ticketing_engine.booking.dto.HoldSeatsRequest;
import com.okemwa.ticketing_engine.discount.dto.ApplyDiscountRequest;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/bookings")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping("/hold")
    public ResponseEntity<BookingResponse> holdSeats(
            @RequestHeader("Idempotency-Key") String idempotencyKey,
            @Valid @RequestBody HoldSeatsRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bookingService.holdSeats(request, idempotencyKey, currentUser));
    }

    @PostMapping("/{bookingId}/confirm")
    public ResponseEntity<BookingResponse> confirmBooking(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(bookingService.confirmBooking(bookingId, currentUser));
    }

    @DeleteMapping("/{bookingId}")
    public ResponseEntity<Void> releaseHold(
            @PathVariable Long bookingId,
            @AuthenticationPrincipal User currentUser
    ) {
        bookingService.releaseHold(bookingId, currentUser);
        return ResponseEntity.noContent().build();
    }

    @GetMapping({"/me", "/my"})
    public ResponseEntity<List<BookingResponse>> getMyBookings(@AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(bookingService.getMyBookings(currentUser));
    }

    @PostMapping("/{bookingId}/apply-discount")
    public ResponseEntity<BookingResponse> applyDiscount(
            @PathVariable Long bookingId,
            @Valid @RequestBody ApplyDiscountRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(bookingService.applyDiscount(bookingId, request.code(), currentUser));
    }

    @GetMapping("/verify/{referenceCode}")
    public ResponseEntity<BookingResponse> verifyBooking(@PathVariable String referenceCode) {
        return ResponseEntity.ok(bookingService.verifyByReferenceCode(referenceCode));
    }

    @GetMapping("/recover")
    public ResponseEntity<BookingResponse> recoverTicket(
            @RequestParam String email,
            @RequestParam(required = false) String referenceCode,
            @RequestParam(required = false) String reference
    ) {
        String code = referenceCode != null && !referenceCode.isBlank() ? referenceCode : reference;
        return ResponseEntity.ok(bookingService.recoverTicket(email, code));
    }
}
