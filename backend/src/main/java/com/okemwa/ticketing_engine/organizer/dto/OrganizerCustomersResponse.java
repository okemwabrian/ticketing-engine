package com.okemwa.ticketing_engine.organizer.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrganizerCustomersResponse(
        int totalCustomers,
        int totalTickets,
        BigDecimal totalRevenue,
        double perCustomerTickets,
        BigDecimal perCustomerRevenue,
        List<CustomerRow> customers
) {
    public record CustomerRow(
            String email,
            String fullName,
            int tickets,
            int events,
            BigDecimal totalSpent,
            Instant firstBoughtAt
    ) {}
}
