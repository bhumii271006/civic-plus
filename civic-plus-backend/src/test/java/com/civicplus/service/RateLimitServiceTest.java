package com.civicplus.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.civicplus.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;

class RateLimitServiceTest {

    @Test
    void throwsTooManyRequestsWhenLimitExceeded() {
        RateLimitService service = new RateLimitService();
        String key = "report:127.0.0.1";

        assertDoesNotThrow(() -> service.checkLimit(key, 3, 60, "Too many requests"));
        assertDoesNotThrow(() -> service.checkLimit(key, 3, 60, "Too many requests"));
        assertDoesNotThrow(() -> service.checkLimit(key, 3, 60, "Too many requests"));

        assertThrows(TooManyRequestsException.class,
                () -> service.checkLimit(key, 3, 60, "Too many requests"));
    }

    @Test
    void isolatesBucketsByKeyAndResetsAfterWindow() throws InterruptedException {
        RateLimitService service = new RateLimitService();

        service.checkLimit("bucket-a", 1, 1, "Limited");
        assertThrows(TooManyRequestsException.class,
                () -> service.checkLimit("bucket-a", 1, 1, "Limited"));

        // Separate bucket is unaffected
        assertDoesNotThrow(() -> service.checkLimit("bucket-b", 1, 60, "Limited"));

        // After window elapses, bucket-a accepts requests again
        Thread.sleep(1100);
        assertDoesNotThrow(() -> service.checkLimit("bucket-a", 1, 1, "Limited"));
    }
}
