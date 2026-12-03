package com.okemwa.ticketing_engine.discount.dto;

import com.okemwa.ticketing_engine.discount.EventDiscount;
import java.time.Instant;

public record DiscountResponse(
        Long id,
        Long eventId,
        String code,
        Integer discountPercent,
        Integer maxUses,
        Integer usedCount,
        Boolean active,
        Instant createdAt
) {
    public static DiscountResponse from(EventDiscount discount) {
        return new DiscountResponse(
                discount.getId(),
                discount.getEvent().getId(),
                discount.getCode(),
                discount.getDiscountPercent(),
                discount.getMaxUses(),
                discount.getUsedCount(),
                discount.getActive(),
                discount.getCreatedAt()
        );
    }
}
