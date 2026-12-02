package com.okemwa.ticketing_engine.booking;

import com.okemwa.ticketing_engine.common.exception.SeatConflictException;
import java.time.Duration;
import java.util.List;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

@Service
public class SeatLockService {

    public static final Duration HOLD_TTL = Duration.ofMinutes(10);

    private static final DefaultRedisScript<Long> ACQUIRE_SCRIPT = new DefaultRedisScript<>("""
            for i, key in ipairs(KEYS) do
                if redis.call('exists', key) == 1 then
                    return i
                end
            end
            for _, key in ipairs(KEYS) do
                redis.call('set', key, ARGV[2], 'EX', ARGV[1])
            end
            return 0
            """, Long.class);

    private static final DefaultRedisScript<Long> RELEASE_SCRIPT = new DefaultRedisScript<>("""
            local released = 0
            for _, key in ipairs(KEYS) do
                if redis.call('get', key) == ARGV[1] then
                    released = released + redis.call('del', key)
                end
            end
            return released
            """, Long.class);

    private final StringRedisTemplate redisTemplate;

    public SeatLockService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void acquireLocks(List<Long> seatIds, String ownerToken) {
        List<String> keys = seatIds.stream().map(this::lockKey).toList();
        Long conflictIndex = redisTemplate.execute(
                ACQUIRE_SCRIPT,
                keys,
                Long.toString(HOLD_TTL.getSeconds()),
                ownerToken
        );
        if (conflictIndex == null) {
            throw new IllegalStateException("Redis did not return a result for the seat lock request");
        }
        if (conflictIndex > 0) {
            int index = Math.toIntExact(conflictIndex - 1);
            throw new SeatConflictException("Seat " + seatIds.get(index) + " is currently held");
        }
    }

    public void releaseLocks(List<Long> seatIds, String ownerToken) {
        if (seatIds == null || seatIds.isEmpty()) {
            return;
        }
        List<String> keys = seatIds.stream().map(this::lockKey).toList();
        Long released = redisTemplate.execute(RELEASE_SCRIPT, keys, ownerToken);
        if (released == null) {
            throw new IllegalStateException("Redis did not return a result while releasing seat locks");
        }
    }

    private String lockKey(Long seatId) {
        return "seat:lock:" + seatId;
    }
}
