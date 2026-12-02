package com.okemwa.ticketing_engine.seat;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.seat.dto.CreateSeatsRequest;
import com.okemwa.ticketing_engine.seat.dto.SeatResponse;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SeatService {

    private final SeatRepository seatRepository;
    private final EventRepository eventRepository;

    public SeatService(SeatRepository seatRepository, EventRepository eventRepository) {
        this.seatRepository = seatRepository;
        this.eventRepository = eventRepository;
    }

    @Transactional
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
}
