package com.civicplus.controller;

import com.civicplus.dto.ApiResponse;
import com.civicplus.dto.LocationReportRequest;
import com.civicplus.dto.ReportResponse;
import com.civicplus.service.LocationReportService;
import com.civicplus.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/reports")
public class LocationReportController {

    private final LocationReportService locationReportService;
    private final RateLimitService rateLimitService;

    public LocationReportController(
            LocationReportService locationReportService,
            RateLimitService rateLimitService) {
        this.locationReportService = locationReportService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping(value = "/location", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ReportResponse>> submitLocationReport(
            @Valid @ModelAttribute LocationReportRequest request,
            @RequestPart("image") MultipartFile image,
            HttpServletRequest httpRequest) {

        rateLimitService.checkLimit(
                "report:" + httpRequest.getRemoteAddr(),
                10,
                600,
                "Too many report submissions from your network. Please wait a few minutes and try again.");

        ReportResponse response = locationReportService.submitReport(request, image);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Location issue report submitted successfully.", response));
    }
}
