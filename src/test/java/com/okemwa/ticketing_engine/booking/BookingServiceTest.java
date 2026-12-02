package com.okemwa.ticketing_engine.booking;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.okemwa.ticketing_engine.booking.dto.HoldSeatsRequest;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.user.User;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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

    @InjectMocks
    private BookingService bookingService;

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
}
