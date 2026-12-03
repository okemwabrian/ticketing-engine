package com.okemwa.ticketing_engine;

import static org.assertj.core.api.Assertions.assertThat;

import com.okemwa.ticketing_engine.booking.BookingRepository;
import com.okemwa.ticketing_engine.booking.BookingService;
import com.okemwa.ticketing_engine.booking.dto.BookingResponse;
import com.okemwa.ticketing_engine.booking.dto.HoldSeatsRequest;
import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import com.okemwa.ticketing_engine.event.Event;
import com.okemwa.ticketing_engine.event.EventRepository;
import com.okemwa.ticketing_engine.event.EventStatus;
import com.okemwa.ticketing_engine.seat.Seat;
import com.okemwa.ticketing_engine.seat.SeatRepository;
import com.okemwa.ticketing_engine.seat.SeatStatus;
import com.okemwa.ticketing_engine.seat.SeatType;
import com.okemwa.ticketing_engine.user.Role;
import com.okemwa.ticketing_engine.user.User;
import com.okemwa.ticketing_engine.user.UserRepository;
import com.okemwa.ticketing_engine.venue.Venue;
import com.okemwa.ticketing_engine.venue.VenueRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@Testcontainers
class TicketingConcurrencyIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:17-alpine")
            .withDatabaseName("ticketing_test")
            .withUsername("test")
            .withPassword("test")
            .withCreateContainerCmdModifier(cmd -> cmd.getHostConfig()
                    .withSecurityOpts(List.of("apparmor:unconfined"))
                    .withUlimits(new com.github.dockerjava.api.model.Ulimit[] {
                        new com.github.dockerjava.api.model.Ulimit("nofile", 65536L, 65536L)
                    }))
            .withStartupTimeout(java.time.Duration.ofSeconds(120));

    @Container
    static final GenericContainer<?> redis = new GenericContainer<>("redis:7-alpine")
            .withExposedPorts(6379);

    @Container
    static final GenericContainer<?> rabbitmq = new GenericContainer<>("rabbitmq:3.13-alpine")
            .withEnv("RABBITMQ_DEFAULT_USER", "test")
            .withEnv("RABBITMQ_DEFAULT_PASS", "test")
            .withExposedPorts(5672);

    @DynamicPropertySource
    static void registerProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.data.redis.host", redis::getHost);
        registry.add("spring.data.redis.port", () -> redis.getMappedPort(6379));
        registry.add("spring.rabbitmq.host", rabbitmq::getHost);
        registry.add("spring.rabbitmq.port", () -> rabbitmq.getMappedPort(5672));
        registry.add("spring.rabbitmq.username", () -> "test");
        registry.add("spring.rabbitmq.password", () -> "test");
        registry.add(
                "application.security.jwt.secret-key",
                () -> "404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970"
        );
    }

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private VenueRepository venueRepository;

    @Autowired
    private EventRepository eventRepository;

    @Autowired
    private SeatRepository seatRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private BookingService bookingService;

    @Test
    void concurrentSeatHoldAllowsOnlyOneWinner() throws Exception {
        User organizer = saveUser("org-test@example.com", "Test Organizer", Role.ORGANIZER);
        User attendeeOne = saveUser("att1@example.com", "Attendee One", Role.ATTENDEE);
        User attendeeTwo = saveUser("att2@example.com", "Attendee Two", Role.ATTENDEE);

        Venue venue = new Venue();
        venue.setName("Test Arena");
        venue.setCity("Nairobi");
        venue.setCountry("Kenya");
        venue.setCapacity(100);
        venue = venueRepository.save(venue);

        Instant startTime = Instant.now().plus(7, ChronoUnit.DAYS);
        Event event = new Event();
        event.setVenue(venue);
        event.setOrganizer(organizer);
        event.setTitle("Concurrency Stress Concert");
        event.setStartTime(startTime);
        event.setEndTime(startTime.plus(4, ChronoUnit.HOURS));
        event.setStatus(EventStatus.PUBLISHED);
        event = eventRepository.save(event);

        Seat seat = new Seat();
        seat.setEvent(event);
        seat.setRowLabel("VIP");
        seat.setSeatNumber("1");
        seat.setSeatType(SeatType.VIP);
        seat.setPrice(new BigDecimal("5000.00"));
        seat.setStatus(SeatStatus.AVAILABLE);
        seat = seatRepository.save(seat);

        Long eventId = event.getId();
        Long seatId = seat.getId();
        User userOne = attendeeOne;
        User userTwo = attendeeTwo;

        CountDownLatch startGate = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> first = pool.submit(
                    holdSeatAfterGate(startGate, eventId, seatId, "race-key-A", userOne)
            );
            Future<Boolean> second = pool.submit(
                    holdSeatAfterGate(startGate, eventId, seatId, "race-key-B", userTwo)
            );
            startGate.countDown();

            assertThat(first.get(15, TimeUnit.SECONDS)).isNotEqualTo(second.get(15, TimeUnit.SECONDS));
            assertThat(bookingRepository.count()).isEqualTo(1);
            assertThat(seatRepository.findById(seatId).orElseThrow().getStatus()).isEqualTo(SeatStatus.HELD);
        } finally {
            pool.shutdownNow();
            assertThat(pool.awaitTermination(5, TimeUnit.SECONDS)).isTrue();
        }
    }

    private User saveUser(String email, String name, Role role) {
        User user = new User();
        user.setFullName(name);
        user.setEmail(email);
        user.setPasswordHash("hashed");
        user.setRole(role);
        return userRepository.save(user);
    }

    private java.util.concurrent.Callable<Boolean> holdSeatAfterGate(
            CountDownLatch startGate,
            Long eventId,
            Long seatId,
            String idempotencyKey,
            User user
    ) {
        return () -> {
            startGate.await();
            try {
                BookingResponse response = bookingService.holdSeats(
                        new HoldSeatsRequest(eventId, List.of(seatId)),
                        idempotencyKey,
                        user
                );
                return "PENDING".equals(response.status());
            } catch (SeatConflictException ex) {
                return false;
            }
        };
    }
}
