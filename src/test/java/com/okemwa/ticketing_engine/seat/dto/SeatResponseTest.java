package com.okemwa.ticketing_engine.seat.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import com.okemwa.ticketing_engine.seat.SeatType;
import java.math.BigDecimal;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class SeatResponseTest {

    @Test
    void reportsExpiredHoldAsAvailable() {
        Seat seat = new Seat();
        seat.setRowLabel("A");
        seat.setSeatNumber("1");
        seat.setSeatType(SeatType.VIP);
        seat.setPrice(new BigDecimal("25.00"));
        seat.setStatus(SeatStatus.HELD);
        seat.setHeldUntil(Instant.now().minusSeconds(1));

        assertEquals("AVAILABLE", SeatResponse.from(seat).status());
    }

    @Test
    void keepsActiveHoldUnavailable() {
        Seat seat = new Seat();
        seat.setRowLabel("A");
        seat.setSeatNumber("1");
        seat.setSeatType(SeatType.VIP);
        seat.setPrice(new BigDecimal("25.00"));
        seat.setStatus(SeatStatus.HELD);
        seat.setHeldUntil(Instant.now().plusSeconds(60));

        assertEquals("HELD", SeatResponse.from(seat).status());
    }
}
