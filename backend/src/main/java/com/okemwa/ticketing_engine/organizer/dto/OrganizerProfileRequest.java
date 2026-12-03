package com.okemwa.ticketing_engine.organizer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record OrganizerProfileRequest(
        @NotBlank @Pattern(regexp = "INDIVIDUAL|BUSINESS", message = "sellerType must be INDIVIDUAL or BUSINESS")
        String sellerType,
        @NotBlank String organizationName,
        String logoUrl,
        String shortBio,
        @NotBlank String location,
        @NotBlank String country,
        String mpesaPayoutType,
        String mpesaPayoutNumber,
        @NotNull Boolean agreementSigned,
        @NotBlank String agreementSignedName
) {}
