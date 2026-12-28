package com.civicplus.dto;

import java.time.LocalDateTime;

public record StatusHistoryDto(
        String previousStatus,
        String newStatus,
        String remarks,
        LocalDateTime createdAt
) {}
