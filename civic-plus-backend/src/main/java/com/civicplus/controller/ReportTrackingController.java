package com.civicplus.controller;

import com.civicplus.dto.ApiResponse;
import com.civicplus.dto.PublicStatsResponse;
import com.civicplus.dto.RecentReportDto;
import com.civicplus.dto.TrackingResponse;
import com.civicplus.service.ReportTrackingService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reports")
public class ReportTrackingController {

    private final ReportTrackingService trackingService;

    public ReportTrackingController(ReportTrackingService trackingService) {
        this.trackingService = trackingService;
    }

    @GetMapping("/track/{reportId}")
    public ResponseEntity<ApiResponse<TrackingResponse>> trackReport(@PathVariable String reportId) {
        TrackingResponse response = trackingService.trackByReportId(reportId);
        return ResponseEntity.ok(ApiResponse.ok("Report found.", response));
    }

    @GetMapping("/statistics")
    public ResponseEntity<ApiResponse<PublicStatsResponse>> getPublicStatistics() {
        PublicStatsResponse stats = trackingService.getPublicStatistics();
        return ResponseEntity.ok(ApiResponse.ok("Statistics retrieved.", stats));
    }

    @GetMapping("/recent")
    public ResponseEntity<ApiResponse<List<RecentReportDto>>> getRecentReports(
            @RequestParam(defaultValue = "6") int limit) {
        List<RecentReportDto> recent = trackingService.getRecentReports(limit);
        return ResponseEntity.ok(ApiResponse.ok("Recent reports retrieved.", recent));
    }
}
