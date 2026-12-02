package com.okemwa.ticketing_engine.messaging;

import com.okemwa.ticketing_engine.booking.Booking;
import com.okemwa.ticketing_engine.booking.BookingItem;
import com.okemwa.ticketing_engine.booking.BookingRepository;
import com.okemwa.ticketing_engine.booking.BookingStatus;
import com.okemwa.ticketing_engine.booking.SeatLockService;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Component
public class ExpiredHoldCleanupJob {

    private static final Logger log = LoggerFactory.getLogger(ExpiredHoldCleanupJob.class);

    private final BookingRepository bookingRepository;
    private final SeatLockService seatLockService;

    public ExpiredHoldCleanupJob(BookingRepository bookingRepository, SeatLockService seatLockService) {
        this.bookingRepository = bookingRepository;
        this.seatLockService = seatLockService;
    }

    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void releaseExpiredHolds() {
        Instant now = Instant.now();
        List<Booking> expiredBookings = bookingRepository
                .findByStatusAndExpiresAtBefore(BookingStatus.PENDING, now);
        if (expiredBookings.isEmpty()) {
            return;
        }

        for (Booking booking : expiredBookings) {
            booking.setStatus(BookingStatus.EXPIRED);
            List<Long> releasedSeatIds = new ArrayList<>();
            for (BookingItem item : booking.getItems()) {
                Seat seat = item.getSeat();
                if (isExpiredHold(seat, now)) {
                    seat.setStatus(SeatStatus.AVAILABLE);
                    seat.setHeldUntil(null);
                    releasedSeatIds.add(seat.getId());
                }
            }
            releaseLocksAfterCommit(releasedSeatIds, booking.getIdempotencyKey());
        }

        bookingRepository.saveAll(expiredBookings);
        log.info("[HOLD CLEANUP] Expired {} pending booking holds", expiredBookings.size());
    }

    private boolean isExpiredHold(Seat seat, Instant now) {
        return seat.getStatus() == SeatStatus.HELD
                && seat.getHeldUntil() != null
                && !seat.getHeldUntil().isAfter(now);
    }

    private void releaseLocksAfterCommit(List<Long> seatIds, String ownerToken) {
        if (seatIds.isEmpty()) {
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                seatLockService.releaseLocks(seatIds, ownerToken);
            }
        });
    }
}
