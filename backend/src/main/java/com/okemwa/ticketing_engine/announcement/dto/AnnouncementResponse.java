package com.okemwa.ticketing_engine.announcement.dto;

import com.okemwa.ticketing_engine.announcement.EventAnnouncement;
import java.time.Instant;

public record AnnouncementResponse(
        Long id,
        Long eventId,
        String title,
        String message,
        String targetSection,
        Instant createdAt
) {
    public static AnnouncementResponse from(EventAnnouncement announcement) {
        return new AnnouncementResponse(
                announcement.getId(),
                announcement.getEvent().getId(),
                announcement.getTitle(),
                announcement.getMessage(),
                announcement.getTargetSection(),
                announcement.getCreatedAt()
        );
    }
}
