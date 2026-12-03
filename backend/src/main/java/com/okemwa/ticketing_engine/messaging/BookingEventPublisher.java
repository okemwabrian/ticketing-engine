package com.okemwa.ticketing_engine.messaging;

import com.okemwa.ticketing_engine.booking.Booking;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;

@Service
public class BookingEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(BookingEventPublisher.class);
    private final RabbitTemplate rabbitTemplate;

    public BookingEventPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publishBookingConfirmed(Booking booking) {
        Map<String, Object> payload = Map.of(
                "bookingId", booking.getId(),
                "userEmail", booking.getUser().getEmail(),
                "eventTitle", booking.getEvent().getTitle(),
                "seatCount", booking.getItems().size(),
                "totalAmount", booking.getTotalAmount().toPlainString()
        );

        rabbitTemplate.convertAndSend(
                RabbitMqConfig.TICKETING_EXCHANGE,
                RabbitMqConfig.BOOKING_CONFIRMED_ROUTING_KEY,
                payload
        );
        log.info("Published booking.confirmed event for bookingId={}", booking.getId());
    }
}
