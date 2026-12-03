package com.okemwa.ticketing_engine.organizer.dto;

import com.okemwa.ticketing_engine.organizer.OrganizerProfile;
import java.time.Instant;

public record OrganizerProfileResponse(
        Long id,
        Long userId,
        String sellerType,
        String organizationName,
        String logoUrl,
        String shortBio,
        String location,
        String country,
        String mpesaPayoutType,
        String mpesaPayoutNumber,
        boolean agreementSigned,
        String agreementSignedName,
        Instant agreementSignedAt,
        String role,
        String token
) {
    public static OrganizerProfileResponse from(OrganizerProfile profile, String role, String token) {
        return new OrganizerProfileResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getSellerType(),
                profile.getOrganizationName(),
                profile.getLogoUrl(),
                profile.getShortBio(),
                profile.getLocation(),
                profile.getCountry(),
                profile.getMpesaPayoutType(),
                profile.getMpesaPayoutNumber(),
                profile.isAgreementSigned(),
                profile.getAgreementSignedName(),
                profile.getAgreementSignedAt(),
                role,
                token
        );
    }
}
