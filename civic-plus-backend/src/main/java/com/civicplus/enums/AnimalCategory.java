package com.civicplus.enums;

public enum AnimalCategory {
    INJURED_ANIMAL("Injured Animal"),
    STRAY_ANIMAL("Stray Animal"),
    ABANDONED_ANIMAL("Abandoned Animal"),
    ANIMAL_ABUSE("Animal Abuse / Cruelty"),
    OTHER_ANIMAL("Other Animal Issues");

    private final String displayName;

    AnimalCategory(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static AnimalCategory fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Animal category is required");
        }
        String normalized = value.trim().toUpperCase();
        for (AnimalCategory cat : values()) {
            if (cat.name().equals(normalized) || cat.displayName.equalsIgnoreCase(value.trim())) {
                return cat;
            }
        }
        throw new IllegalArgumentException("Invalid animal category: " + value);
    }
}
