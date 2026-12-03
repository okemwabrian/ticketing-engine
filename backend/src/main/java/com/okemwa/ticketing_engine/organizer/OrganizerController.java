package com.okemwa.ticketing_engine.organizer;

import com.okemwa.ticketing_engine.booking.Booking;
import com.okemwa.ticketing_engine.booking.BookingRepository;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerCustomersResponse;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerCustomersResponse.CustomerRow;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerProfileRequest;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerProfileResponse;
import com.okemwa.ticketing_engine.user.User;
import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/organizer")
public class OrganizerController {

    private final BookingRepository bookingRepository;
    private final OrganizerProfileService profileService;

    public OrganizerController(BookingRepository bookingRepository, OrganizerProfileService profileService) {
        this.bookingRepository = bookingRepository;
        this.profileService = profileService;
    }

    @PostMapping("/profile")
    public ResponseEntity<OrganizerProfileResponse> upsertProfile(
            @Valid @RequestBody OrganizerProfileRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ResponseEntity.ok(profileService.upsertProfile(request, currentUser));
    }

    @GetMapping("/profile")
    public ResponseEntity<OrganizerProfileResponse> getMyProfile(@AuthenticationPrincipal User currentUser) {
        return profileService.getMyProfile(currentUser)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/customers")
    @PreAuthorize("hasAnyRole('ORGANIZER', 'ADMIN')")
    @Transactional(readOnly = true)
    public ResponseEntity<OrganizerCustomersResponse> getCustomers(@AuthenticationPrincipal User currentUser) {
        List<Booking> bookings = bookingRepository.findConfirmedByOrganizerId(currentUser.getId());

        Map<Long, CustomerAccumulator> byUser = new LinkedHashMap<>();
        int totalTickets = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;

        for (Booking booking : bookings) {
            User buyer = booking.getUser();
            int seatCount = booking.getItems().size();
            BigDecimal amount = booking.getTotalAmount() != null ? booking.getTotalAmount() : BigDecimal.ZERO;
            Instant boughtAt = booking.getConfirmedAt() != null ? booking.getConfirmedAt() : booking.getCreatedAt();

            totalTickets += seatCount;
            totalRevenue = totalRevenue.add(amount);

            CustomerAccumulator acc = byUser.computeIfAbsent(
                    buyer.getId(),
                    id -> new CustomerAccumulator(buyer.getEmail(), buyer.getFullName(), boughtAt)
            );
            acc.tickets += seatCount;
            acc.eventIds.add(booking.getEvent().getId());
            acc.totalSpent = acc.totalSpent.add(amount);
            if (boughtAt != null && (acc.firstBoughtAt == null || boughtAt.isBefore(acc.firstBoughtAt))) {
                acc.firstBoughtAt = boughtAt;
            }
        }

        List<CustomerRow> rows = byUser.values().stream()
                .map(acc -> new CustomerRow(
                        acc.email,
                        acc.fullName,
                        acc.tickets,
                        acc.eventIds.size(),
                        acc.totalSpent,
                        acc.firstBoughtAt
                ))
                .toList();

        int totalCustomers = rows.size();
        double perCustomerTickets = totalCustomers > 0
                ? Math.round(((double) totalTickets / totalCustomers) * 100.0) / 100.0
                : 0.0;
        BigDecimal perCustomerRevenue = totalCustomers > 0
                ? totalRevenue.divide(BigDecimal.valueOf(totalCustomers), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        return ResponseEntity.ok(new OrganizerCustomersResponse(
                totalCustomers,
                totalTickets,
                totalRevenue,
                perCustomerTickets,
                perCustomerRevenue,
                rows
        ));
    }

    private static final class CustomerAccumulator {
        final String email;
        final String fullName;
        int tickets = 0;
        final Set<Long> eventIds = new HashSet<>();
        BigDecimal totalSpent = BigDecimal.ZERO;
        Instant firstBoughtAt;

        CustomerAccumulator(String email, String fullName, Instant firstBoughtAt) {
            this.email = email;
            this.fullName = fullName;
            this.firstBoughtAt = firstBoughtAt;
        }
    }
}
