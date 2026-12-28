package com.civicplus.enums;

public enum LocationIssueCategory {
    POTHOLES("Potholes / Damaged Roads"),
    GARBAGE_DUMPING("Garbage Dumping"),
    BROKEN_STREETLIGHTS("Broken Streetlights"),
    WATER_LEAKAGE("Water Leakage"),
    DRAINAGE_PROBLEMS("Drainage Problems"),
    DAMAGED_PUBLIC_PROPERTY("Damaged Public Property"),
    OTHER_ISSUES("Other Issues");

    private final String displayName;

    LocationIssueCategory(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }

    public static LocationIssueCategory fromValue(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Issue category is required");
        }
        String normalized = value.trim().toUpperCase();
        for (LocationIssueCategory cat : values()) {
            if (cat.name().equals(normalized) || cat.displayName.equalsIgnoreCase(value.trim())) {
                return cat;
            }
        }
        throw new IllegalArgumentException("Invalid issue category: " + value);
    }
}
