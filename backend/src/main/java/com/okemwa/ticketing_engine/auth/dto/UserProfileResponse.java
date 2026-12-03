package com.okemwa.ticketing_engine.auth.dto;

public record UserProfileResponse(
        Long id,
        String fullName,
        String email,
        String role
) {}
