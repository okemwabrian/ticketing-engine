package com.okemwa.ticketing_engine.event.dto;

public record FlashSaleRequest(
        Boolean isFlashSale,
        String flashSaleLabel
) {}
