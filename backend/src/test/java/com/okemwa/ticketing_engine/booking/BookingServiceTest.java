package com.okemwa.ticketing_engine.booking;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.okemwa.ticketing_engine.announcement.EventAnnouncementRepository;
import com.okemwa.ticketing_engine.booking.dto.HoldSeatsRequest;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.discount.EventDiscountRepository;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.event.EventStatus;
import com.okemwa.ticketing_engine.messaging.BookingEventPublisher;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import com.okemwa.ticketing_engine.seat.SeatType;
import com.okemwa.ticketing_engine.user.User;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@ExtendWith(MockitoExtension.class)
class BookingServiceTest {

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private SeatRepository seatRepository;

    @Mock
    private SeatLockService seatLockService;

    @Mock
    private BookingEventPublisher bookingEventPublisher;

    @Mock
    private EventDiscountRepository discountRepository;

    @Mock
    private EventAnnouncementRepository announcementRepository;

    private BookingService bookingService;

    @BeforeEach
    void setUp() {
        bookingService = new BookingService(
                bookingRepository,
                eventRepository,
                seatRepository,
                seatLockService,
                bookingEventPublisher,
                discountRepository,
                announcementRepository
        );
    }

    @AfterEach
    void clearTransactionSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void rejectsAnotherUsersIdempotencyKey() {
        User bookingOwner = mock(User.class);
        User requestingUser = mock(User.class);
        when(bookingOwner.getId()).thenReturn(1L);
        when(requestingUser.getId()).thenReturn(2L);

        Booking existingBooking = new Booking();
        existingBooking.setUser(bookingOwner);
        when(bookingRepository.findWithDetailsByIdempotencyKey("shared-key"))
                .thenReturn(Optional.of(existingBooking));

        assertThrows(
                SeatConflictException.class,
                () -> bookingService.holdSeats(
                        new HoldSeatsRequest(10L, List.of(20L)),
                        "shared-key",
                        requestingUser
                )
        );
    }

    @Test
    void rejectsAlreadyBookedSeatAndReleasesLockAfterRollback() {
        User user = new User();
        Event event = new Event();
        ReflectionTestUtils.setField(event, "id", 10L);
        event.setStatus(EventStatus.PUBLISHED);
        Seat seat = new Seat();
        ReflectionTestUtils.setField(seat, "id", 5L);
        seat.setRowLabel("A");
        seat.setSeatNumber("1");
        seat.setSeatType(SeatType.VIP);
        seat.setStatus(SeatStatus.BOOKED);

        when(bookingRepository.findWithDetailsByIdempotencyKey("idem-new")).thenReturn(Optional.empty());
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));
        when(seatRepository.findByEventIdAndIdIn(10L, List.of(5L))).thenReturn(List.of(seat));

        TransactionSynchronizationManager.initSynchronization();
        assertThrows(
                SeatConflictException.class,
                () -> bookingService.holdSeats(new HoldSeatsRequest(10L, List.of(5L)), "idem-new", user)
        );
        List<TransactionSynchronization> synchronizations =
                TransactionSynchronizationManager.getSynchronizations();
        TransactionSynchronizationManager.clearSynchronization();
        synchronizations.forEach(sync -> sync.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK));

        verify(seatLockService).releaseLocks(List.of(5L), "idem-new");
        verify(bookingRepository, never()).saveAndFlush(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void publishesConfirmationOnlyAfterTransactionCommit() {
        User user = new User();
        user.setEmail("attendee@example.com");
        ReflectionTestUtils.setField(user, "id", 1L);
        Event event = new Event();
        event.setTitle("Test event");
        ReflectionTestUtils.setField(event, "id", 10L);
        Seat seat = new Seat();
        ReflectionTestUtils.setField(seat, "id", 5L);
        seat.setRowLabel("A");
        seat.setSeatNumber("1");
        seat.setSeatType(SeatType.VIP);
        seat.setStatus(SeatStatus.HELD);
        seat.setHeldUntil(java.time.Instant.now().plusSeconds(60));
        BookingItem item = new BookingItem();
        item.setSeat(seat);
        item.setUnitPrice(new BigDecimal("2500.00"));
        Booking booking = new Booking();
        ReflectionTestUtils.setField(booking, "id", 99L);
        booking.setUser(user);
        booking.setEvent(event);
        booking.setStatus(BookingStatus.PENDING);
        booking.setExpiresAt(java.time.Instant.now().plusSeconds(60));
        booking.setIdempotencyKey("idem-confirm");
        booking.setTotalAmount(new BigDecimal("2500.00"));
        booking.addItem(item);

        when(bookingRepository.findWithDetailsById(99L)).thenReturn(Optional.of(booking));
        when(bookingRepository.saveAndFlush(booking)).thenReturn(booking);

        TransactionSynchronizationManager.initSynchronization();
        bookingService.confirmBooking(99L, user);
        assertEquals(BookingStatus.CONFIRMED, booking.getStatus());
        org.mockito.Mockito.verifyNoInteractions(bookingEventPublisher);

        List<TransactionSynchronization> synchronizations =
                TransactionSynchronizationManager.getSynchronizations();
        TransactionSynchronizationManager.clearSynchronization();
        synchronizations.forEach(TransactionSynchronization::afterCommit);

        verify(seatLockService).releaseLocks(List.of(5L), "idem-confirm");
        verify(bookingEventPublisher).publishBookingConfirmed(booking);
    }
}
