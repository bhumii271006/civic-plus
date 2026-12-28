package com.civicplus.service;

import com.civicplus.dto.PublicStatsResponse;
import com.civicplus.dto.RecentReportDto;
import com.civicplus.dto.StatusHistoryDto;
import com.civicplus.dto.TrackingResponse;
import com.civicplus.entity.AnimalReport;
import com.civicplus.entity.LocationReport;
import com.civicplus.enums.ReportStatus;
import com.civicplus.enums.ReportType;
import com.civicplus.exception.BadRequestException;
import com.civicplus.exception.ResourceNotFoundException;
import com.civicplus.repository.AnimalReportRepository;
import com.civicplus.repository.LocationReportRepository;
import com.civicplus.repository.ReportStatusHistoryRepository;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportTrackingService {

    private final AnimalReportRepository animalReportRepository;
    private final LocationReportRepository locationReportRepository;
    private final ReportStatusHistoryRepository historyRepository;

    public ReportTrackingService(
            AnimalReportRepository animalReportRepository,
            LocationReportRepository locationReportRepository,
            ReportStatusHistoryRepository historyRepository) {
        this.animalReportRepository = animalReportRepository;
        this.locationReportRepository = locationReportRepository;
        this.historyRepository = historyRepository;
    }

    @Transactional(readOnly = true)
    public TrackingResponse trackByReportId(String rawReportId) {
        if (rawReportId == null || rawReportId.isBlank()) {
            throw new BadRequestException("Please enter a valid Report ID.");
        }
        String normalizedId = rawReportId.trim().toUpperCase(Locale.ROOT);
        if (normalizedId.length() > 40) {
            throw new BadRequestException("Invalid Report ID format.");
        }

        Optional<AnimalReport> animalOpt = animalReportRepository.findByReportId(normalizedId);
        if (animalOpt.isPresent()) {
            AnimalReport r = animalOpt.get();
            String title = r.getAnimalType() != null && !r.getAnimalType().isBlank()
                    ? r.getAnimalCategory().getDisplayName() + " - " + r.getAnimalType()
                    : r.getAnimalCategory().getDisplayName();
            return new TrackingResponse(
                    r.getReportId(),
                    ReportType.ANIMAL.name(),
                    ReportType.ANIMAL.getDisplayName(),
                    r.getAnimalCategory().name(),
                    r.getAnimalCategory().getDisplayName(),
                    title,
                    r.getDescription(),
                    r.getAddress(),
                    r.getStatus().name(),
                    statusMessageFor(r.getStatus()),
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    loadHistory(r.getReportId())
            );
        }

        Optional<LocationReport> locationOpt = locationReportRepository.findByReportId(normalizedId);
        if (locationOpt.isPresent()) {
            LocationReport r = locationOpt.get();
            String publicLocation = r.getLocality() != null && !r.getLocality().isBlank()
                    ? r.getLocality() + " (" + r.getAddress() + ")"
                    : r.getAddress();
            return new TrackingResponse(
                    r.getReportId(),
                    ReportType.LOCATION.name(),
                    ReportType.LOCATION.getDisplayName(),
                    r.getIssueCategory().name(),
                    r.getIssueCategory().getDisplayName(),
                    r.getIssueTitle(),
                    r.getDescription(),
                    publicLocation,
                    r.getStatus().name(),
                    statusMessageFor(r.getStatus()),
                    r.getCreatedAt(),
                    r.getUpdatedAt(),
                    loadHistory(r.getReportId())
            );
        }

        throw new ResourceNotFoundException("No report found with ID: " + normalizedId);
    }

    @Transactional(readOnly = true)
    public PublicStatsResponse getPublicStatistics() {
        long animalTotal = animalReportRepository.count();
        long locationTotal = locationReportRepository.count();
        long pending = animalReportRepository.countByStatus(ReportStatus.PENDING)
                + locationReportRepository.countByStatus(ReportStatus.PENDING);
        long inProgress = animalReportRepository.countByStatus(ReportStatus.IN_PROGRESS)
                + locationReportRepository.countByStatus(ReportStatus.IN_PROGRESS);
        long resolved = animalReportRepository.countByStatus(ReportStatus.RESOLVED)
                + locationReportRepository.countByStatus(ReportStatus.RESOLVED);

        return new PublicStatsResponse(
                animalTotal + locationTotal,
                pending,
                inProgress,
                resolved
        );
    }

    @Transactional(readOnly = true)
    public List<RecentReportDto> getRecentReports(int limit) {
        int safeLimit = Math.max(1, Math.min(limit, 12));
        List<RecentReportDto> combined = new ArrayList<>();

        for (AnimalReport r : animalReportRepository.findTop10ByOrderByCreatedAtDesc()) {
            combined.add(new RecentReportDto(
                    r.getReportId(),
                    ReportType.ANIMAL.name(),
                    ReportType.ANIMAL.getDisplayName(),
                    r.getAnimalCategory().name(),
                    r.getAnimalCategory().getDisplayName(),
                    r.getStatus().name(),
                    r.getCreatedAt()
            ));
        }

        for (LocationReport r : locationReportRepository.findTop10ByOrderByCreatedAtDesc()) {
            combined.add(new RecentReportDto(
                    r.getReportId(),
                    ReportType.LOCATION.name(),
                    ReportType.LOCATION.getDisplayName(),
                    r.getIssueCategory().name(),
                    r.getIssueCategory().getDisplayName(),
                    r.getStatus().name(),
                    r.getCreatedAt()
            ));
        }

        return combined.stream()
                .sorted(Comparator.comparing(RecentReportDto::createdAt).reversed())
                .limit(safeLimit)
                .toList();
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

    private String statusMessageFor(ReportStatus status) {
        return switch (status) {
            case PENDING -> "Your report has been received and is awaiting review by our team.";
            case IN_PROGRESS -> "Our team is actively working with the concerned department to resolve this issue.";
            case RESOLVED -> "This issue has been marked as resolved. Thank you for helping improve your community.";
            case REJECTED -> "This report could not be processed (for example, invalid or duplicate entry). Check remarks below.";
        };
    }
}
