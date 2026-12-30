package com.civicplus.dto;

public record LoginResponseDto(
        Long id,
        String name,
        String email,
        String role,
        String token
) {}
