package com.civicplus.service;

import com.civicplus.exception.TooManyRequestsException;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;

/**
 * Lightweight in-memory sliding-window rate limiter to protect public
 * submission endpoints and admin login from automated abuse.
 */
@Service
public class RateLimitService {

    private final ConcurrentHashMap<String, Deque<Long>> buckets = new ConcurrentHashMap<>();

    public void checkLimit(String bucketKey, int maxRequests, long windowSeconds, String message) {
        long now = Instant.now().getEpochSecond();
        long cutoff = now - windowSeconds;

        Deque<Long> timestamps = buckets.computeIfAbsent(bucketKey, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() <= cutoff) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxRequests) {
                throw new TooManyRequestsException(message);
            }
            timestamps.addLast(now);
        }
    }
}
