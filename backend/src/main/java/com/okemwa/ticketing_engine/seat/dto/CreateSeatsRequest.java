package com.okemwa.ticketing_engine.seat.dto;

import com.okemwa.ticketing_engine.seat.SeatType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreateSeatsRequest(
        @NotBlank(message = "Row label is required")
        @Size(max = 20, message = "Row label must not exceed 20 characters")
        String rowLabel,
        @Min(1) int startSeatNumber,
        @Min(1) int endSeatNumber,
        @NotNull SeatType seatType,
        @NotNull @DecimalMin(value = "0.00", message = "Price cannot be negative") BigDecimal price
) {}
