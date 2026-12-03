package com.okemwa.ticketing_engine.messaging;

import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
public class BookingEventConsumer {

    private static final Logger log = LoggerFactory.getLogger(BookingEventConsumer.class);

    @RabbitListener(queues = RabbitMqConfig.BOOKING_CONFIRMED_QUEUE)
    public void handleBookingConfirmed(Map<String, Object> event) {
        Object bookingId = required(event, "bookingId");
        Object userEmail = required(event, "userEmail");
        Object eventTitle = required(event, "eventTitle");
        Object seatCount = required(event, "seatCount");

        String qrTicketCode = "QR-" + bookingId + "-"
                + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        log.info(
                "[ASYNC WORKER] Generated QR ticket [{}] for {} ({} seats) -> Event: '{}'. "
                        + "Confirmation email queued.",
                qrTicketCode,
                userEmail,
                seatCount,
                eventTitle
        );
    }

    private Object required(Map<String, Object> event, String key) {
        Object value = event.get(key);
        if (value == null) {
            throw new IllegalArgumentException("Booking event is missing required field: " + key);
        }
        return value;
    }
}
