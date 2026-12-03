package com.okemwa.ticketing_engine.messaging;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.okemwa.ticketing_engine.booking.Booking;
import com.okemwa.ticketing_engine.booking.BookingItem;
import com.okemwa.ticketing_engine.booking.BookingRepository;
import com.okemwa.ticketing_engine.booking.BookingStatus;
import com.okemwa.ticketing_engine.booking.SeatLockService;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

class ExpiredHoldCleanupJobTest {

    private final BookingRepository bookingRepository = org.mockito.Mockito.mock(BookingRepository.class);
    private final SeatLockService seatLockService = org.mockito.Mockito.mock(SeatLockService.class);

    @AfterEach
    void clearTransactionSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void releasesOnlyExpiredSeatHoldsAfterCommit() {
        Instant now = Instant.now();
        Seat expiredSeat = seat(11L, now.minusSeconds(1));
        Seat renewedSeat = seat(12L, now.plusSeconds(60));

        Booking booking = new Booking();
        booking.setStatus(BookingStatus.PENDING);
        booking.setExpiresAt(now.minusSeconds(1));
        booking.setIdempotencyKey("expired-hold");
        booking.addItem(item(expiredSeat));
        booking.addItem(item(renewedSeat));
        when(bookingRepository.findByStatusAndExpiresAtBefore(eq(BookingStatus.PENDING), any(Instant.class)))
                .thenReturn(List.of(booking));

        ExpiredHoldCleanupJob job = new ExpiredHoldCleanupJob(bookingRepository, seatLockService);
        TransactionSynchronizationManager.initSynchronization();
        job.releaseExpiredHolds();

        assertEquals(BookingStatus.EXPIRED, booking.getStatus());
        assertEquals(SeatStatus.AVAILABLE, expiredSeat.getStatus());
        assertEquals(SeatStatus.HELD, renewedSeat.getStatus());
        verify(bookingRepository).saveAll(List.of(booking));

        List<TransactionSynchronization> synchronizations =
                TransactionSynchronizationManager.getSynchronizations();
        TransactionSynchronizationManager.clearSynchronization();
        synchronizations.forEach(TransactionSynchronization::afterCommit);

        verify(seatLockService).releaseLocks(List.of(11L), "expired-hold");
    }

    private Seat seat(Long id, Instant heldUntil) {
        Seat seat = new Seat();
        ReflectionTestUtils.setField(seat, "id", id);
        seat.setStatus(SeatStatus.HELD);
        seat.setHeldUntil(heldUntil);
        return seat;
    }

    private BookingItem item(Seat seat) {
        BookingItem item = new BookingItem();
        item.setSeat(seat);
        return item;
    }
}
