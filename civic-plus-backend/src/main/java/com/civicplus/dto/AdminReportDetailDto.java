package com.civicplus.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record AdminReportDetailDto(
        String reportId,
        String reportType,
        String reportTypeLabel,
        String citizenName,
        String mobileNumber,
        String email,
        String category,
        String categoryLabel,
        String title,
        String animalType,
        String description,
        String address,
        String locality,
        BigDecimal latitude,
        BigDecimal longitude,
        String status,
        String imageUrl,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<StatusHistoryDto> statusHistory
) {}
