package com.civicplus.enums;

public enum ReportType {
    ANIMAL("Animal Issue"),
    LOCATION("Location Issue");

    private final String displayName;

    ReportType(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
