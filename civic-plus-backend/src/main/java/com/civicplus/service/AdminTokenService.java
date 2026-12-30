package com.civicplus.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Lightweight, zero-dependency HMAC-SHA256 Bearer token service for cross-site
 * admin authentication (reliable on mobile Safari/Chrome even when third-party
 * cookies are blocked).
 */
@Service
public class AdminTokenService {

    private static final Logger log = LoggerFactory.getLogger(AdminTokenService.class);
    private static final String HMAC_ALG = "HmacSHA256";
    private static final Base64.Encoder B64_URL_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder B64_URL_DEC = Base64.getUrlDecoder();

    private final ObjectMapper objectMapper;
    private final byte[] secretKey;
    private final long ttlSeconds;

    public AdminTokenService(
            ObjectMapper objectMapper,
            @Value("${civicplus.auth.token-secret:}") String configuredSecret,
            @Value("${civicplus.auth.token-ttl-seconds:28800}") long ttlSeconds) {
        this.objectMapper = objectMapper;
        this.ttlSeconds = ttlSeconds > 0 ? ttlSeconds : 28800L;

        if (configuredSecret != null && !configuredSecret.isBlank()) {
            this.secretKey = sha256(configuredSecret.trim().getBytes(StandardCharsets.UTF_8));
        } else {
            byte[] randomBytes = new byte[32];
            new SecureRandom().nextBytes(randomBytes);
            this.secretKey = randomBytes;
            log.info("AUTH_TOKEN_SECRET not set; using an ephemeral random signing key for this process.");
        }
    }

    public String issueToken(String email, String role) {
        long now = Instant.now().getEpochSecond();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", email);
        payload.put("role", normalizeRole(role));
        payload.put("iat", now);
        payload.put("exp", now + ttlSeconds);

        try {
            byte[] payloadBytes = objectMapper.writeValueAsBytes(payload);
            String payloadPart = B64_URL_ENC.encodeToString(payloadBytes);
            byte[] sigBytes = hmac(payloadPart.getBytes(StandardCharsets.US_ASCII));
            String sigPart = B64_URL_ENC.encodeToString(sigBytes);
            return payloadPart + "." + sigPart;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign authentication token", ex);
        }
    }

    public Optional<TokenClaims> parseAndVerify(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.trim().split("\\.");
        if (parts.length != 2 || parts[0].isEmpty() || parts[1].isEmpty()) {
            return Optional.empty();
        }

        try {
            byte[] expectedSig = hmac(parts[0].getBytes(StandardCharsets.US_ASCII));
            byte[] providedSig = B64_URL_DEC.decode(parts[1]);
            if (!MessageDigest.isEqual(expectedSig, providedSig)) {
                return Optional.empty();
            }

            byte[] payloadBytes = B64_URL_DEC.decode(parts[0]);
            Map<String, Object> map = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Object subObj = map.get("sub");
            Object roleObj = map.get("role");
            Object expObj = map.get("exp");
            if (!(subObj instanceof String sub) || sub.isBlank() || !(expObj instanceof Number expNum)) {
                return Optional.empty();
            }
            long now = Instant.now().getEpochSecond();
            if (expNum.longValue() <= now) {
                return Optional.empty();
            }
            String role = roleObj instanceof String r && !r.isBlank() ? normalizeRole(r) : "ROLE_ADMIN";
            return Optional.of(new TokenClaims(sub, role, expNum.longValue()));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String normalizeRole(String role) {
        String clean = (role == null || role.isBlank()) ? "ADMIN" : role.trim().toUpperCase();
        return clean.startsWith("ROLE_") ? clean : "ROLE_" + clean;
    }

    private byte[] hmac(byte[] data) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALG);
        mac.init(new SecretKeySpec(secretKey, HMAC_ALG));
        return mac.doFinal(data);
    }

    private static byte[] sha256(byte[] input) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(input);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    public record TokenClaims(String email, String role, long expiresAtEpochSeconds) {}
}
