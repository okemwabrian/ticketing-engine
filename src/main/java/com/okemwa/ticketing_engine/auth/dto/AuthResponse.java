package com.okemwa.ticketing_engine.auth.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        String email,
        String role
) {}
