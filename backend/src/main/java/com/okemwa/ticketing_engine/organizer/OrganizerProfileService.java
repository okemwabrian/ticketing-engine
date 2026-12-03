package com.okemwa.ticketing_engine.organizer;

import com.okemwa.ticketing_engine.common.exception.ResourceNotFoundException;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerProfileRequest;
import com.okemwa.ticketing_engine.organizer.dto.OrganizerProfileResponse;
import com.okemwa.ticketing_engine.organizer.dto.PublicOrganizerResponse;
import com.okemwa.ticketing_engine.security.JwtService;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import com.okemwa.ticketing_engine.user.UserRepository;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrganizerProfileService {

    private final OrganizerProfileRepository profileRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;
    private final JwtService jwtService;

    public OrganizerProfileService(
            OrganizerProfileRepository profileRepository,
            UserRepository userRepository,
            EventRepository eventRepository,
            JwtService jwtService
    ) {
        this.profileRepository = profileRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
        this.jwtService = jwtService;
    }

    @Transactional
    public OrganizerProfileResponse upsertProfile(OrganizerProfileRequest request, User currentUser) {
        if (!Boolean.TRUE.equals(request.agreementSigned())) {
            throw new IllegalArgumentException("You must accept the Organizer Merchant & M-Pesa Settlement Agreement");
        }

        User user = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        OrganizerProfile profile = profileRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    OrganizerProfile p = new OrganizerProfile();
                    p.setUser(user);
                    return p;
                });

        profile.setSellerType(request.sellerType().trim().toUpperCase(Locale.ROOT));
        profile.setOrganizationName(request.organizationName().trim());
        profile.setLogoUrl(request.logoUrl() != null && !request.logoUrl().isBlank() ? request.logoUrl().trim() : null);
        profile.setShortBio(request.shortBio() != null && !request.shortBio().isBlank() ? request.shortBio().trim() : null);
        profile.setLocation(request.location().trim());
        profile.setCountry(request.country().trim());
        profile.setMpesaPayoutType(
                request.mpesaPayoutType() != null && !request.mpesaPayoutType().isBlank()
                        ? request.mpesaPayoutType().trim().toUpperCase(Locale.ROOT)
                        : "PHONE"
        );
        profile.setMpesaPayoutNumber(
                request.mpesaPayoutNumber() != null && !request.mpesaPayoutNumber().isBlank()
                        ? request.mpesaPayoutNumber().trim()
                        : null
        );
        profile.setAgreementSigned(true);
        profile.setAgreementSignedName(request.agreementSignedName().trim());
        if (profile.getAgreementSignedAt() == null) {
            profile.setAgreementSignedAt(Instant.now());
        }

        OrganizerProfile saved = profileRepository.saveAndFlush(profile);

        if (user.getRole() == Role.ATTENDEE) {
            user.setRole(Role.ORGANIZER);
            userRepository.saveAndFlush(user);
        }

        String freshToken = jwtService.generateToken(user, user.getRole().name());
        return OrganizerProfileResponse.from(saved, user.getRole().name(), freshToken);
    }

    @Transactional(readOnly = true)
    public Optional<OrganizerProfileResponse> getMyProfile(User currentUser) {
        return profileRepository.findByUserId(currentUser.getId())
                .map(p -> OrganizerProfileResponse.from(p, currentUser.getRole().name(), null));
    }

    @Transactional(readOnly = true)
    public PublicOrganizerResponse getPublicOrganizerForEvent(Long eventId) {
        Event event = eventRepository.findWithDetailsById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Event not found with id: " + eventId));

        User organizer = event.getOrganizer();
        Optional<OrganizerProfile> profileOpt = profileRepository.findByUserId(organizer.getId());

        if (profileOpt.isPresent()) {
            OrganizerProfile p = profileOpt.get();
            return new PublicOrganizerResponse(
                    p.getOrganizationName(),
                    p.getSellerType(),
                    p.getLogoUrl(),
                    p.getShortBio(),
                    p.getLocation(),
                    p.getCountry(),
                    p.isAgreementSigned()
            );
        }

        return new PublicOrganizerResponse(
                organizer.getFullName(),
                "INDIVIDUAL",
                null,
                null,
                event.getVenue() != null ? event.getVenue().getCity() : "Kenya",
                event.getVenue() != null && event.getVenue().getCountry() != null ? event.getVenue().getCountry() : "Kenya",
                false
        );
    }
}
