package com.civicplus.dto;

import java.time.LocalDateTime;

public record ContactMessageDto(
        Long id,
        String name,
        String email,
        String subject,
        String message,
        boolean isRead,
        LocalDateTime createdAt
) {}
