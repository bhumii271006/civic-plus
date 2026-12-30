package com.civicplus.service;

import com.civicplus.dto.AdminReportDetailDto;
import com.civicplus.dto.AdminReportSummaryDto;
import com.civicplus.dto.ContactMessageDto;
import com.civicplus.dto.DashboardStatsResponse;
import com.civicplus.dto.DashboardStatsResponse.TrendPoint;
import com.civicplus.dto.PagedResponse;
import com.civicplus.dto.StatusHistoryDto;
import com.civicplus.dto.StatusUpdateRequest;
import com.civicplus.entity.Admin;
import com.civicplus.entity.AnimalReport;
import com.civicplus.entity.ContactMessage;
import com.civicplus.entity.LocationReport;
import com.civicplus.entity.ReportStatusHistory;
import com.civicplus.enums.AnimalCategory;
import com.civicplus.enums.LocationIssueCategory;
import com.civicplus.enums.ReportStatus;
import com.civicplus.enums.ReportType;
import com.civicplus.exception.BadRequestException;
import com.civicplus.exception.ConflictException;
import com.civicplus.exception.ResourceNotFoundException;
import com.civicplus.repository.AnimalReportRepository;
import com.civicplus.repository.ContactMessageRepository;
import com.civicplus.repository.LocationReportRepository;
import com.civicplus.repository.ReportStatusHistoryRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private static final DateTimeFormatter MONTH_LABEL = DateTimeFormatter.ofPattern("MMM yy");

    private final AnimalReportRepository animalReportRepository;
    private final LocationReportRepository locationReportRepository;
    private final ReportStatusHistoryRepository historyRepository;
    private final ContactMessageRepository contactMessageRepository;
    private final FileStorageService fileStorageService;

    public AdminService(
            AnimalReportRepository animalReportRepository,
            LocationReportRepository locationReportRepository,
            ReportStatusHistoryRepository historyRepository,
            ContactMessageRepository contactMessageRepository,
            FileStorageService fileStorageService) {
        this.animalReportRepository = animalReportRepository;
        this.locationReportRepository = locationReportRepository;
        this.historyRepository = historyRepository;
        this.contactMessageRepository = contactMessageRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public DashboardStatsResponse getDashboardStats() {
        long pending = 0L;
        long inProgress = 0L;
        long resolved = 0L;
        long rejected = 0L;
        long animalTotal = 0L;
        long locationTotal = 0L;

        for (Object[] row : animalReportRepository.countGroupedByStatus()) {
            ReportStatus st = (ReportStatus) row[0];
            long c = ((Number) row[1]).longValue();
            animalTotal += c;
            switch (st) {
                case PENDING -> pending += c;
                case IN_PROGRESS -> inProgress += c;
                case RESOLVED -> resolved += c;
                case REJECTED -> rejected += c;
            }
        }
        for (Object[] row : locationReportRepository.countGroupedByStatus()) {
            ReportStatus st = (ReportStatus) row[0];
            long c = ((Number) row[1]).longValue();
            locationTotal += c;
            switch (st) {
                case PENDING -> pending += c;
                case IN_PROGRESS -> inProgress += c;
                case RESOLVED -> resolved += c;
                case REJECTED -> rejected += c;
            }
        }

        long contactMessages = contactMessageRepository.count();
        long unreadContactMessages = contactMessageRepository.countByIsReadFalse();

        Map<String, Long> categoryCounts = new LinkedHashMap<>();
        for (Object[] row : animalReportRepository.countGroupedByCategory()) {
            AnimalCategory cat = (AnimalCategory) row[0];
            categoryCounts.put(cat.getDisplayName(), ((Number) row[1]).longValue());
        }
        for (Object[] row : locationReportRepository.countGroupedByCategory()) {
            LocationIssueCategory cat = (LocationIssueCategory) row[0];
            categoryCounts.put(cat.getDisplayName(), ((Number) row[1]).longValue());
        }

        Map<String, Long> statusCounts = new LinkedHashMap<>();
        statusCounts.put("PENDING", pending);
        statusCounts.put("IN_PROGRESS", inProgress);
        statusCounts.put("RESOLVED", resolved);
        statusCounts.put("REJECTED", rejected);

        List<TrendPoint> monthlyTrend = buildMonthlyTrend(6);

        // Fetch at most 10 newest rows per table instead of loading entire tables into memory
        List<AdminReportSummaryDto> recentCombined = new ArrayList<>();
        for (AnimalReport r : animalReportRepository.findTop10ByOrderByCreatedAtDesc()) {
            recentCombined.add(toSummary(r));
        }
        for (LocationReport r : locationReportRepository.findTop10ByOrderByCreatedAtDesc()) {
            recentCombined.add(toSummary(r));
        }
        recentCombined.sort(Comparator.comparing(AdminReportSummaryDto::createdAt).reversed());
        List<AdminReportSummaryDto> recentReports =
                recentCombined.size() > 6 ? recentCombined.subList(0, 6) : recentCombined;

        return new DashboardStatsResponse(
                animalTotal + locationTotal,
                animalTotal,
                locationTotal,
                pending,
                inProgress,
                resolved,
                rejected,
                contactMessages,
                unreadContactMessages,
                categoryCounts,
                statusCounts,
                monthlyTrend,
                recentReports
        );
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdminReportSummaryDto> listReports(
            String rawType,
            String rawSearch,
            String rawCategory,
            String rawStatus,
            LocalDate fromDate,
            LocalDate toDate,
            int page,
            int size) {

        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));

        String type = (rawType == null || rawType.isBlank()) ? "ALL" : rawType.trim().toUpperCase(Locale.ROOT);
        String search = (rawSearch == null || rawSearch.isBlank()) ? null : rawSearch.trim();
        ReportStatus status = parseStatusOptional(rawStatus);
        LocalDateTime fromDateTime = fromDate != null ? fromDate.atStartOfDay() : null;
        LocalDateTime toDateTime = toDate != null ? toDate.atTime(LocalTime.MAX) : null;

        boolean includeAnimal = "ALL".equals(type) || "ANIMAL".equals(type);
        boolean includeLocation = "ALL".equals(type) || "LOCATION".equals(type);
        if (!includeAnimal && !includeLocation) {
            throw new BadRequestException("Invalid report type filter: " + rawType);
        }

        AnimalCategory animalCategoryFilter = null;
        LocationIssueCategory locationCategoryFilter = null;
        if (rawCategory != null && !rawCategory.isBlank()) {
            String catVal = rawCategory.trim().toUpperCase(Locale.ROOT);
            try {
                animalCategoryFilter = AnimalCategory.fromValue(catVal);
                includeLocation = false;
            } catch (IllegalArgumentException ignored) {
                try {
                    locationCategoryFilter = LocationIssueCategory.fromValue(catVal);
                    includeAnimal = false;
                } catch (IllegalArgumentException ex) {
                    throw new BadRequestException("Invalid category filter: " + rawCategory);
                }
            }
        }

        List<AdminReportSummaryDto> combined = new ArrayList<>();
        if (includeAnimal) {
            for (AnimalReport r : animalReportRepository.filterReports(search, animalCategoryFilter, status, fromDateTime, toDateTime)) {
                combined.add(toSummary(r));
            }
        }
        if (includeLocation) {
            for (LocationReport r : locationReportRepository.filterReports(search, locationCategoryFilter, status, fromDateTime, toDateTime)) {
                combined.add(toSummary(r));
            }
        }

        combined.sort(Comparator.comparing(AdminReportSummaryDto::createdAt).reversed());

        long totalItems = combined.size();
        int totalPages = (int) Math.ceil((double) totalItems / safeSize);
        int start = safePage * safeSize;
        int end = Math.min(start + safeSize, combined.size());
        List<AdminReportSummaryDto> pageItems = start >= combined.size() ? List.of() : combined.subList(start, end);

        return new PagedResponse<>(pageItems, safePage, safeSize, totalItems, totalPages);
    }

    @Transactional(readOnly = true)
    public AdminReportDetailDto getReportDetail(String rawReportId) {
        String reportId = normalizeReportId(rawReportId);

        Optional<AnimalReport> animalOpt = animalReportRepository.findByReportId(reportId);
        if (animalOpt.isPresent()) {
            AnimalReport r = animalOpt.get();
            String title = r.getAnimalType() != null && !r.getAnimalType().isBlank()
                    ? r.getAnimalCategory().getDisplayName() + " - " + r.getAnimalType()
                    : r.getAnimalCategory().getDisplayName();
            return new AdminReportDetailDto(
                    r.getReportId(),
                    ReportType.ANIMAL.name(),
                    ReportType.ANIMAL.getDisplayName(),
                    r.getCitizenName(),
                    r.getMobileNumber(),
                    r.getEmail(),
                    r.getAnimalCategory().name(),
                    r.getAnimalCategory().getDisplayName(),
                    title,
                    r.getAnimalType(),
                    r.getDescription(),
                    r.getAddress(),
                    null,
                    r.getLatitude(),
                    r.getLongitude(),
                    r.getStatus().name(),
                    "/api/admin/reports/" + r.getReportId() + "/image",
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    loadHistory(r.getReportId())
            );
        }

        Optional<LocationReport> locationOpt = locationReportRepository.findByReportId(reportId);
        if (locationOpt.isPresent()) {
            LocationReport r = locationOpt.get();
            return new AdminReportDetailDto(
                    r.getReportId(),
                    ReportType.LOCATION.name(),
                    ReportType.LOCATION.getDisplayName(),
                    r.getCitizenName(),
                    r.getMobileNumber(),
                    r.getEmail(),
                    r.getIssueCategory().name(),
                    r.getIssueCategory().getDisplayName(),
                    r.getIssueTitle(),
                    null,
                    r.getDescription(),
                    r.getAddress(),
                    r.getLocality(),
                    r.getLatitude(),
                    r.getLongitude(),
                    r.getStatus().name(),
                    "/api/admin/reports/" + r.getReportId() + "/image",
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    loadHistory(r.getReportId())
            );
        }

        throw new ResourceNotFoundException("Report not found: " + reportId);
    }

    @Transactional
    public AdminReportDetailDto updateReportStatus(String rawReportId, StatusUpdateRequest request, Admin admin) {
        String reportId = normalizeReportId(rawReportId);
        ReportStatus nextStatus = parseStatusRequired(request.getStatus());
        String remarks = (request.getRemarks() == null || request.getRemarks().isBlank())
                ? "Status updated to " + nextStatus.getDisplayName() + "."
                : request.getRemarks().trim();

        Optional<AnimalReport> animalOpt = animalReportRepository.findByReportId(reportId);
        if (animalOpt.isPresent()) {
            AnimalReport report = animalOpt.get();
            ReportStatus current = report.getStatus();
            validateTransition(current, nextStatus);
            report.setStatus(nextStatus);
            animalReportRepository.save(report);
            recordHistory(reportId, ReportType.ANIMAL, current, nextStatus, admin, remarks);
            return getReportDetail(reportId);
        }

        Optional<LocationReport> locationOpt = locationReportRepository.findByReportId(reportId);
        if (locationOpt.isPresent()) {
            LocationReport report = locationOpt.get();
            ReportStatus current = report.getStatus();
            validateTransition(current, nextStatus);
            report.setStatus(nextStatus);
            locationReportRepository.save(report);
            recordHistory(reportId, ReportType.LOCATION, current, nextStatus, admin, remarks);
            return getReportDetail(reportId);
        }

        throw new ResourceNotFoundException("Report not found: " + reportId);
    }

    @Transactional(readOnly = true)
    public FileStorageService.StoredImage loadReportImage(String rawReportId) {
        String reportId = normalizeReportId(rawReportId);
        Optional<AnimalReport> animalOpt = animalReportRepository.findByReportId(reportId);
        if (animalOpt.isPresent()) {
            return fileStorageService.loadImage(animalOpt.get().getImagePath());
        }
        Optional<LocationReport> locationOpt = locationReportRepository.findByReportId(reportId);
        if (locationOpt.isPresent()) {
            return fileStorageService.loadImage(locationOpt.get().getImagePath());
        }
        throw new ResourceNotFoundException("Report not found: " + reportId);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContactMessageDto> listContactMessages(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        Page<ContactMessage> result = contactMessageRepository.findAllByOrderByCreatedAtDesc(
                PageRequest.of(safePage, safeSize));
        List<ContactMessageDto> items = result.getContent().stream()
                .map(m -> new ContactMessageDto(
                        m.getId(),
                        m.getName(),
                        m.getEmail(),
                        m.getSubject(),
                        m.getMessage(),
                        m.isRead(),
                        m.getCreatedAt()
                ))
                .toList();
        return new PagedResponse<>(items, safePage, safeSize, result.getTotalElements(), result.getTotalPages());
    }

    private void validateTransition(ReportStatus current, ReportStatus next) {
        if (current == next) {
            throw new ConflictException("Report is already in status " + current.getDisplayName() + ".");
        }
        if (current == ReportStatus.RESOLVED || current == ReportStatus.REJECTED) {
            throw new BadRequestException("Cannot change status of a finalized (" + current.getDisplayName() + ") report.");
        }
    }

    private void recordHistory(
            String reportId,
            ReportType type,
            ReportStatus prev,
            ReportStatus next,
            Admin admin,
            String remarks) {
        ReportStatusHistory history = new ReportStatusHistory();
        history.setReportId(reportId);
        history.setReportType(type);
        history.setPreviousStatus(prev);
        history.setNewStatus(next);
        history.setChangedBy(admin);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }

    private List<TrendPoint> buildMonthlyTrend(int months) {
        YearMonth currentMonth = YearMonth.now();
        YearMonth startMonth = currentMonth.minusMonths(months - 1L);
        LocalDateTime fromDateTime = startMonth.atDay(1).atStartOfDay();

        Map<YearMonth, Long> animalByMonth = new LinkedHashMap<>();
        Map<YearMonth, Long> locationByMonth = new LinkedHashMap<>();
        for (int i = 0; i < months; i++) {
            YearMonth ym = startMonth.plusMonths(i);
            animalByMonth.put(ym, 0L);
            locationByMonth.put(ym, 0L);
        }

        // Projection query loads only createdAt timestamps instead of full entity rows
        for (LocalDateTime createdAt : animalReportRepository.findCreatedAtSince(fromDateTime)) {
            if (createdAt != null) {
                animalByMonth.computeIfPresent(YearMonth.from(createdAt), (k, v) -> v + 1);
            }
        }
        for (LocalDateTime createdAt : locationReportRepository.findCreatedAtSince(fromDateTime)) {
            if (createdAt != null) {
                locationByMonth.computeIfPresent(YearMonth.from(createdAt), (k, v) -> v + 1);
            }
        }

        List<TrendPoint> points = new ArrayList<>();
        for (YearMonth ym : animalByMonth.keySet()) {
            points.add(new TrendPoint(
                    ym.format(MONTH_LABEL),
                    animalByMonth.get(ym),
                    locationByMonth.get(ym)
            ));
        }
        return points;
    }

    private AdminReportSummaryDto toSummary(AnimalReport r) {
        String title = r.getAnimalType() != null && !r.getAnimalType().isBlank()
                ? r.getAnimalCategory().getDisplayName() + " - " + r.getAnimalType()
                : r.getAnimalCategory().getDisplayName();
        return new AdminReportSummaryDto(
                r.getReportId(),
                r.getCitizenName(),
                r.getAnimalCategory().name(),
                r.getAnimalCategory().getDisplayName(),
                ReportType.ANIMAL.name(),
                ReportType.ANIMAL.getDisplayName(),
                title,
                r.getAddress(),
                r.getStatus().name(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    private AdminReportSummaryDto toSummary(LocationReport r) {
        return new AdminReportSummaryDto(
                r.getReportId(),
                r.getCitizenName(),
                r.getIssueCategory().name(),
                r.getIssueCategory().getDisplayName(),
                ReportType.LOCATION.name(),
                ReportType.LOCATION.getDisplayName(),
                r.getIssueTitle(),
                r.getLocality() != null && !r.getLocality().isBlank() ? r.getLocality() : r.getAddress(),
                r.getStatus().name(),
                r.getCreatedAt(),
                r.getUpdatedAt()
        );
    }

    private List<StatusHistoryDto> loadHistory(String reportId) {
        return historyRepository.findByReportIdOrderByCreatedAtAsc(reportId).stream()
                .map(h -> new StatusHistoryDto(
                        h.getPreviousStatus() != null ? h.getPreviousStatus().name() : null,
                        h.getNewStatus().name(),
                        h.getRemarks(),
                        h.getCreatedAt()
                ))
                .toList();
    }

    private ReportStatus parseStatusOptional(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return parseStatusRequired(raw);
    }

    private ReportStatus parseStatusRequired(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new BadRequestException("Report status is required.");
        }
        try {
            return ReportStatus.valueOf(raw.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid report status: " + raw);
        }
    }

    private String normalizeReportId(String rawReportId) {
        if (rawReportId == null || rawReportId.isBlank()) {
            throw new BadRequestException("Report ID is required.");
        }
        return rawReportId.trim().toUpperCase(Locale.ROOT);
    }
}
