package com.okemwa.ticketing_engine.seat;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.seat.dto.CreateSeatsRequest;
import com.okemwa.ticketing_engine.seat.dto.SeatResponse;
import com.okemwa.ticketing_engine.seat.dto.SeatSummaryResponse;
import com.okemwa.ticketing_engine.seat.dto.SeatSummaryResponse.TierSummary;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SeatService {

    private static final List<String> ORDERED_TIERS = List.of("VVIP", "VIP", "STANDARD", "EARLY_BIRD", "AT_GATE");

    private final SeatRepository seatRepository;
    private final EventRepository eventRepository;

    public SeatService(SeatRepository seatRepository, EventRepository eventRepository) {
        this.seatRepository = seatRepository;
        this.eventRepository = eventRepository;
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#eventId")
    public List<SeatResponse> createSeatsForEvent(Long eventId, CreateSeatsRequest request, User currentUser) {
        if (request.endSeatNumber() < request.startSeatNumber()) {
            throw new IllegalArgumentException("endSeatNumber must be greater than or equal to startSeatNumber");
        }

        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));

        boolean isOwner = event.getOrganizer().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.ADMIN;
        if (!isOwner && !isAdmin) {
            throw new AccessDeniedException("You do not own this event");
        }

        String rowLabel = request.rowLabel().trim().toUpperCase(Locale.ROOT);
        List<String> seatNumbers = new ArrayList<>();
        for (long number = request.startSeatNumber(); number <= request.endSeatNumber(); number++) {
            seatNumbers.add(Long.toString(number));
        }
        if (seatRepository.existsByEventIdAndRowLabelAndSeatNumberIn(eventId, rowLabel, seatNumbers)) {
            throw new SeatConflictException("One or more seats already exist in row " + rowLabel);
        }

        List<Seat> seatsToSave = new ArrayList<>(seatNumbers.size());
        for (String seatNumber : seatNumbers) {
            Seat seat = new Seat();
            seat.setEvent(event);
            seat.setRowLabel(rowLabel);
            seat.setSeatNumber(seatNumber);
            seat.setSeatType(request.seatType());
            seat.setPrice(request.price());
            seat.setStatus(SeatStatus.AVAILABLE);
            seatsToSave.add(seat);
        }
        return seatRepository.saveAll(seatsToSave).stream()
                .map(SeatResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SeatResponse> getSeatsForEvent(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found with id: " + eventId);
        }
        return seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId).stream()
                .map(SeatResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SeatSummaryResponse getSeatSummary(Long eventId) {
        if (!eventRepository.existsById(eventId)) {
            throw new ResourceNotFoundException("Event not found with id: " + eventId);
        }
        List<Seat> seats = seatRepository.findByEventIdOrderByRowLabelAscSeatNumberAsc(eventId);
        Instant now = Instant.now();

        Map<String, TierAccumulator> byTier = new LinkedHashMap<>();
        for (String tier : ORDERED_TIERS) {
            byTier.put(tier, new TierAccumulator(tier));
        }

        int totalSeats = 0;
        int availableSeats = 0;
        int heldSeats = 0;
        int bookedSeats = 0;

        for (Seat seat : seats) {
            SeatStatus effective = seat.getStatus();
            if (effective == SeatStatus.HELD && seat.getHeldUntil() != null && seat.getHeldUntil().isBefore(now)) {
                effective = SeatStatus.AVAILABLE;
            }
            String section = seat.getSeatType() == SeatType.REGULAR ? "STANDARD" : seat.getSeatType().name();
            TierAccumulator acc = byTier.computeIfAbsent(section, TierAccumulator::new);

            totalSeats++;
            acc.total++;
            if (effective == SeatStatus.AVAILABLE) {
                availableSeats++;
                acc.available++;
            } else if (effective == SeatStatus.HELD) {
                heldSeats++;
                acc.held++;
            } else {
                bookedSeats++;
                acc.booked++;
            }

            BigDecimal price = seat.getPrice();
            if (price != null) {
                if (acc.minPrice == null || price.compareTo(acc.minPrice) < 0) acc.minPrice = price;
                if (acc.maxPrice == null || price.compareTo(acc.maxPrice) > 0) acc.maxPrice = price;
            }
        }

        List<TierSummary> tiers = byTier.values().stream()
                .filter(t -> t.total > 0)
                .map(t -> new TierSummary(
                        t.section,
                        t.total,
                        t.available,
                        t.held,
                        t.booked,
                        t.minPrice != null ? t.minPrice : BigDecimal.ZERO,
                        t.maxPrice != null ? t.maxPrice : BigDecimal.ZERO
                ))
                .toList();

        return new SeatSummaryResponse(eventId, totalSeats, availableSeats, heldSeats, bookedSeats, tiers);
    }

    private static final class TierAccumulator {
        final String section;
        int total = 0;
        int available = 0;
        int held = 0;
        int booked = 0;
        BigDecimal minPrice;
        BigDecimal maxPrice;

        TierAccumulator(String section) {
            this.section = section;
        }
    }
}
