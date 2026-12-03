package com.okemwa.ticketing_engine.announcement.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateAnnouncementRequest(
        @NotBlank @Size(max = 160) String title,
        @NotBlank String message,
        @Size(max = 60) String targetSection
) {}
