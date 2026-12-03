package com.okemwa.ticketing_engine.discount.dto;

import jakarta.validation.constraints.NotBlank;

public record ApplyDiscountRequest(
        @NotBlank String code
) {}
