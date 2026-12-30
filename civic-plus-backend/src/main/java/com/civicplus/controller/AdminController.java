package com.civicplus.controller;

import com.civicplus.dto.AdminReportDetailDto;
import com.civicplus.dto.AdminReportSummaryDto;
import com.civicplus.dto.ApiResponse;
import com.civicplus.dto.ContactMessageDto;
import com.civicplus.dto.DashboardStatsResponse;
import com.civicplus.dto.PagedResponse;
import com.civicplus.dto.StatusUpdateRequest;
import com.civicplus.entity.Admin;
import com.civicplus.service.AdminService;
import com.civicplus.service.AuthService;
import com.civicplus.service.ContactService;
import com.civicplus.service.FileStorageService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.Map;
import org.springframework.core.io.Resource;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AuthService authService;
    private final ContactService contactService;

    public AdminController(AdminService adminService, AuthService authService, ContactService contactService) {
        this.adminService = adminService;
        this.authService = authService;
        this.contactService = contactService;
    }

    @GetMapping("/dashboard/stats")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> dashboardStats() {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard statistics retrieved.", adminService.getDashboardStats()));
    }

    @GetMapping("/reports")
    public ResponseEntity<ApiResponse<PagedResponse<AdminReportSummaryDto>>> listAllReports(
            @RequestParam(defaultValue = "ALL") String type,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PagedResponse<AdminReportSummaryDto> result =
                adminService.listReports(type, search, category, status, fromDate, toDate, page, size);
        return ResponseEntity.ok(ApiResponse.ok("Reports retrieved.", result));
    }

    @GetMapping("/reports/animal")
    public ResponseEntity<ApiResponse<PagedResponse<AdminReportSummaryDto>>> listAnimalReports(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PagedResponse<AdminReportSummaryDto> result =
                adminService.listReports("ANIMAL", search, category, status, fromDate, toDate, page, size);
        return ResponseEntity.ok(ApiResponse.ok("Animal reports retrieved.", result));
    }

    @GetMapping("/reports/location")
    public ResponseEntity<ApiResponse<PagedResponse<AdminReportSummaryDto>>> listLocationReports(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PagedResponse<AdminReportSummaryDto> result =
                adminService.listReports("LOCATION", search, category, status, fromDate, toDate, page, size);
        return ResponseEntity.ok(ApiResponse.ok("Location reports retrieved.", result));
    }

    @GetMapping("/reports/{reportId}")
    public ResponseEntity<ApiResponse<AdminReportDetailDto>> getReportDetail(@PathVariable String reportId) {
        return ResponseEntity.ok(ApiResponse.ok("Report details retrieved.", adminService.getReportDetail(reportId)));
    }

    @PatchMapping("/reports/{reportId}/status")
    public ResponseEntity<ApiResponse<AdminReportDetailDto>> updateReportStatus(
            @PathVariable String reportId,
            @Valid @RequestBody StatusUpdateRequest request,
            Authentication authentication) {
        Admin admin = authService.getAuthenticatedAdmin(authentication);
        AdminReportDetailDto updated = adminService.updateReportStatus(reportId, request, admin);
        return ResponseEntity.ok(ApiResponse.ok("Report status updated successfully.", updated));
    }

    @GetMapping("/reports/{reportId}/image")
    public ResponseEntity<Resource> getReportImage(@PathVariable String reportId) {
        FileStorageService.StoredImage image = adminService.loadReportImage(reportId);
        return ResponseEntity.ok()
                .contentType(image.mediaType())
                .cacheControl(CacheControl.noStore().mustRevalidate())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + image.filename() + "\"")
                .header("X-Content-Type-Options", "nosniff")
                .body(image.resource());
    }

    @GetMapping("/contact-messages")
    public ResponseEntity<ApiResponse<PagedResponse<ContactMessageDto>>> listContactMessages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.ok("Contact messages retrieved.", adminService.listContactMessages(page, size)));
    }

    @GetMapping("/contact-messages/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> unreadContactMessageCount() {
        return ResponseEntity.ok(ApiResponse.ok(
                "Unread contact message count retrieved.",
                Map.of("unreadCount", contactService.countUnread())));
    }

    @PatchMapping("/contact-messages/{id}/read")
    public ResponseEntity<ApiResponse<ContactMessageDto>> markContactMessageAsRead(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Message marked as read.", contactService.markAsRead(id)));
    }
}
