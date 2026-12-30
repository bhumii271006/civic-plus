package com.civicplus.config;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Lightweight self-ping scheduler to keep Render free-tier services warm
 * before the 15-minute idle spin-down window.
 */
@Component
public class KeepAliveScheduler {

    private static final Logger log = LoggerFactory.getLogger(KeepAliveScheduler.class);

    private final boolean enabled;
    private final String healthUrl;
    private final HttpClient httpClient;

    public KeepAliveScheduler(
            @Value("${app.keep-alive.enabled:true}") boolean enabled,
            @Value("${app.keep-alive.url:}") String configuredUrl) {
        this.enabled = enabled;
        this.healthUrl = resolveHealthUrl(configuredUrl);
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();
    }

    private static String resolveHealthUrl(String rawUrl) {
        String envUrl = System.getenv("RENDER_EXTERNAL_URL");
        String base = (envUrl != null && !envUrl.isBlank()) ? envUrl : rawUrl;
        if (base == null || base.isBlank()) {
            return "";
        }
        String trimmed = base.trim().replaceAll("/+$", "");
        if (trimmed.startsWith("http://localhost") || trimmed.startsWith("http://127.0.0.1")) {
            return "";
        }
        return trimmed + "/api/health";
    }

    @Scheduled(fixedRate = 600_000, initialDelay = 60_000)
    public void pingSelf() {
        if (!enabled || healthUrl.isEmpty()) {
            return;
        }
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(healthUrl))
                    .timeout(Duration.ofSeconds(10))
                    .GET()
                    .build();
            HttpResponse<Void> response = httpClient.send(request, HttpResponse.BodyHandlers.discarding());
            log.info("Keep-alive ping {} -> HTTP {}", healthUrl, response.statusCode());
        } catch (Exception ex) {
            log.warn("Keep-alive ping failed for {}: {}", healthUrl, ex.getMessage());
        }
    }
}
