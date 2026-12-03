package com.okemwa.ticketing_engine.booking;

import com.okemwa.ticketing_engine.announcement.EventAnnouncementRepository;
import com.okemwa.ticketing_engine.announcement.dto.AnnouncementResponse;
import com.okemwa.ticketing_engine.booking.dto.BookingResponse;
import com.okemwa.ticketing_engine.booking.dto.HoldSeatsRequest;
import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.config.CacheConfig;
import com.okemwa.ticketing_engine.discount.EventDiscount;
import com.okemwa.ticketing_engine.discount.EventDiscountRepository;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.event.EventStatus;
import com.okemwa.ticketing_engine.messaging.BookingEventPublisher;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import com.okemwa.ticketing_engine.user.User;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final EventRepository eventRepository;
    private final SeatRepository seatRepository;
    private final SeatLockService seatLockService;
    private final BookingEventPublisher bookingEventPublisher;
    private final EventDiscountRepository discountRepository;
    private final EventAnnouncementRepository announcementRepository;

    public BookingService(
            BookingRepository bookingRepository,
            EventRepository eventRepository,
            SeatRepository seatRepository,
            SeatLockService seatLockService,
            BookingEventPublisher bookingEventPublisher,
            EventDiscountRepository discountRepository,
            EventAnnouncementRepository announcementRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.eventRepository = eventRepository;
        this.seatRepository = seatRepository;
        this.seatLockService = seatLockService;
        this.bookingEventPublisher = bookingEventPublisher;
        this.discountRepository = discountRepository;
        this.announcementRepository = announcementRepository;
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, key = "#request.eventId()")
    public BookingResponse holdSeats(HoldSeatsRequest request, String idempotencyKey, User currentUser) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new IllegalArgumentException("Idempotency-Key header is required");
        }
        String key = idempotencyKey.trim();
        if (key.length() > 255) {
            throw new IllegalArgumentException("Idempotency-Key must not exceed 255 characters");
        }

        Optional<Booking> existing = bookingRepository.findWithDetailsByIdempotencyKey(key);
        if (existing.isPresent()) {
            Booking booking = existing.get();
            if (!booking.getUser().getId().equals(currentUser.getId())) {
                throw new SeatConflictException("Idempotency-Key has already been used");
            }
            return BookingResponse.from(booking);
        }

        if (request.seatIds().stream().distinct().count() != request.seatIds().size()) {
            throw new IllegalArgumentException("seatIds must not contain duplicates");
        }
        List<Long> sortedSeatIds = request.seatIds().stream().sorted().toList();

        Event event = eventRepository.findById(request.eventId())
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + request.eventId()));
        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new IllegalArgumentException("Tickets can only be reserved for PUBLISHED events");
        }

        seatLockService.acquireLocks(sortedSeatIds, key);
        releaseLocksAfterRollback(sortedSeatIds, key);

        List<Seat> seats = seatRepository.findByEventIdAndIdIn(event.getId(), sortedSeatIds);
        if (seats.size() != sortedSeatIds.size()) {
            throw new ResourceNotFoundException("One or more seats do not belong to event " + event.getId());
        }

        Instant now = Instant.now();
        Instant holdExpiry = now.plus(SeatLockService.HOLD_TTL);
        BigDecimal totalAmount = BigDecimal.ZERO;
        Booking booking = new Booking();
        booking.setUser(currentUser);
        booking.setEvent(event);
        booking.setStatus(BookingStatus.PENDING);
        booking.setExpiresAt(holdExpiry);
        booking.setIdempotencyKey(key);

        for (Seat seat : seats) {
            boolean activelyHeld = seat.getStatus() == SeatStatus.HELD
                    && seat.getHeldUntil() != null
                    && seat.getHeldUntil().isAfter(now);
            if (seat.getStatus() == SeatStatus.BOOKED || activelyHeld) {
                throw new SeatConflictException(
                        "Seat " + seat.getRowLabel() + "-" + seat.getSeatNumber() + " is not available"
                );
            }

            seat.setStatus(SeatStatus.HELD);
            seat.setHeldUntil(holdExpiry);
            BookingItem item = new BookingItem();
            item.setSeat(seat);
            item.setUnitPrice(seat.getPrice());
            booking.addItem(item);
            totalAmount = totalAmount.add(seat.getPrice());
        }

        booking.setOriginalAmount(totalAmount);
        booking.setDiscountAmount(BigDecimal.ZERO);
        booking.setTotalAmount(totalAmount);
        seatRepository.flush();
        Booking savedBooking = bookingRepository.saveAndFlush(booking);
        return BookingResponse.from(savedBooking);
    }

    @Transactional(noRollbackFor = SeatConflictException.class)
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, allEntries = true)
    public BookingResponse confirmBooking(Long bookingId, User currentUser) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));
        if (!booking.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not own this booking");
        }
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return BookingResponse.from(booking);
        }

        Instant now = Instant.now();
        if (booking.getStatus() != BookingStatus.PENDING
                || booking.getExpiresAt() == null
                || !booking.getExpiresAt().isAfter(now)) {
            booking.setStatus(BookingStatus.EXPIRED);
            throw new SeatConflictException("Booking hold has expired. Please select your seats again.");
        }

        List<Long> seatIds = booking.getItems().stream()
                .map(item -> {
                    Seat seat = item.getSeat();
                    if (seat.getStatus() != SeatStatus.HELD
                            || seat.getHeldUntil() == null
                            || !seat.getHeldUntil().isAfter(now)) {
                        throw new SeatConflictException("One or more seats are no longer held by this booking");
                    }
                    seat.setStatus(SeatStatus.BOOKED);
                    seat.setHeldUntil(null);
                    return seat.getId();
                })
                .toList();

        booking.setStatus(BookingStatus.CONFIRMED);
        booking.setExpiresAt(null);
        booking.setConfirmedAt(now);
        if (booking.getReferenceCode() == null) {
            booking.setReferenceCode("EP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT));
        }
        if (booking.getTicketCode() == null) {
            booking.setTicketCode("EVT-QR-" + UUID.randomUUID().toString().toUpperCase(Locale.ROOT));
        }

        seatRepository.flush();
        Booking confirmed = bookingRepository.saveAndFlush(booking);
        releaseLocksAndPublishAfterCommit(confirmed, seatIds, booking.getIdempotencyKey());
        return BookingResponse.from(confirmed);
    }

    @Transactional
    @CacheEvict(value = CacheConfig.EVENT_DETAILS_CACHE, allEntries = true)
    public void releaseHold(Long bookingId, User currentUser) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));
        if (!booking.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not own this booking");
        }
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            throw new SeatConflictException("Confirmed bookings cannot be released");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            return;
        }

        List<Long> seatIds = booking.getItems().stream()
                .map(item -> {
                    Seat seat = item.getSeat();
                    if (seat.getStatus() == SeatStatus.HELD) {
                        seat.setStatus(SeatStatus.AVAILABLE);
                        seat.setHeldUntil(null);
                    }
                    return seat.getId();
                })
                .toList();

        booking.setStatus(BookingStatus.EXPIRED);
        booking.setExpiresAt(null);
        seatRepository.flush();
        bookingRepository.saveAndFlush(booking);

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                seatLockService.releaseLocks(seatIds, booking.getIdempotencyKey());
            }
        });
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(User currentUser) {
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(currentUser.getId()).stream()
                .map(BookingResponse::from)
                .toList();
    }

    @Transactional
    public BookingResponse applyDiscount(Long bookingId, String rawCode, User currentUser) {
        Booking booking = bookingRepository.findWithDetailsById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found with id: " + bookingId));
        if (!booking.getUser().getId().equals(currentUser.getId())) {
            throw new AccessDeniedException("You do not own this booking");
        }
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new IllegalArgumentException("Discounts can only be applied to PENDING holds");
        }
        if (rawCode == null || rawCode.isBlank()) {
            throw new IllegalArgumentException("Discount code is required");
        }

        String code = rawCode.trim().toUpperCase(Locale.ROOT);
        EventDiscount discount = discountRepository
                .findByEventIdAndCodeIgnoreCaseAndActiveTrue(booking.getEvent().getId(), code)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or inactive discount code: " + code));

        int maxUses = discount.getMaxUses() != null ? discount.getMaxUses() : Integer.MAX_VALUE;
        int usedCount = discount.getUsedCount() != null ? discount.getUsedCount() : 0;
        if (usedCount >= maxUses) {
            throw new IllegalArgumentException("Discount code " + code + " has reached its usage limit");
        }

        BigDecimal original = booking.getOriginalAmount() != null ? booking.getOriginalAmount() : booking.getTotalAmount();
        BigDecimal discountAmount = original
                .multiply(BigDecimal.valueOf(discount.getDiscountPercent()))
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        BigDecimal finalAmount = original.subtract(discountAmount).max(BigDecimal.ZERO);

        booking.setOriginalAmount(original);
        booking.setDiscountCode(discount.getCode());
        booking.setDiscountAmount(discountAmount);
        booking.setTotalAmount(finalAmount);

        discount.setUsedCount(usedCount + 1);
        discountRepository.save(discount);

        return BookingResponse.from(bookingRepository.saveAndFlush(booking));
    }

    @Transactional(readOnly = true)
    public BookingResponse verifyByReferenceCode(String referenceCode) {
        if (referenceCode == null || referenceCode.isBlank()) {
            throw new IllegalArgumentException("referenceCode is required");
        }
        Booking booking = bookingRepository.findConfirmedByReferenceCode(referenceCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No verified ticket found for reference " + referenceCode));
        List<AnnouncementResponse> announcements = announcementRepository
                .findByEventIdOrderByCreatedAtDesc(booking.getEvent().getId())
                .stream()
                .map(AnnouncementResponse::from)
                .toList();
        return BookingResponse.from(booking, announcements);
    }

    @Transactional(readOnly = true)
    public BookingResponse recoverTicket(String email, String referenceCode) {
        if (email == null || email.isBlank() || referenceCode == null || referenceCode.isBlank()) {
            throw new IllegalArgumentException("Both email and referenceCode are required");
        }
        Booking booking = bookingRepository.findConfirmedForRecovery(email.trim(), referenceCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No confirmed ticket found for email and reference " + referenceCode.trim()
                ));
        return BookingResponse.from(booking);
    }

    private void releaseLocksAfterRollback(List<Long> seatIds, String ownerToken) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    seatLockService.releaseLocks(seatIds, ownerToken);
                }
            }
        });
    }

    private void releaseLocksAndPublishAfterCommit(Booking booking, List<Long> seatIds, String ownerToken) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                seatLockService.releaseLocks(seatIds, ownerToken);
                bookingEventPublisher.publishBookingConfirmed(booking);
            }
        });
    }
}
