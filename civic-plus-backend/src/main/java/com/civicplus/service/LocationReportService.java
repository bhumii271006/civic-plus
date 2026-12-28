package com.civicplus.service;

import com.civicplus.dto.LocationReportRequest;
import com.civicplus.dto.ReportResponse;
import com.civicplus.entity.LocationReport;
import com.civicplus.entity.ReportStatusHistory;
import com.civicplus.enums.LocationIssueCategory;
import com.civicplus.enums.ReportStatus;
import com.civicplus.enums.ReportType;
import com.civicplus.exception.BadRequestException;
import com.civicplus.repository.LocationReportRepository;
import com.civicplus.repository.ReportStatusHistoryRepository;
import com.civicplus.util.ReportIdGenerator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class LocationReportService {

    private final LocationReportRepository locationReportRepository;
    private final ReportStatusHistoryRepository historyRepository;
    private final FileStorageService fileStorageService;
    private final ReportIdGenerator reportIdGenerator;

    public LocationReportService(
            LocationReportRepository locationReportRepository,
            ReportStatusHistoryRepository historyRepository,
            FileStorageService fileStorageService,
            ReportIdGenerator reportIdGenerator) {
        this.locationReportRepository = locationReportRepository;
        this.historyRepository = historyRepository;
        this.fileStorageService = fileStorageService;
        this.reportIdGenerator = reportIdGenerator;
    }

    @Transactional
    public ReportResponse submitReport(LocationReportRequest request, MultipartFile image) {
        LocationIssueCategory category;
        try {
            category = LocationIssueCategory.fromValue(request.getIssueCategory());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(ex.getMessage());
        }

        String storedFilename = fileStorageService.storeImage(image);
        try {
            String reportId = reportIdGenerator.generate(ReportType.LOCATION);

            LocationReport report = new LocationReport();
            report.setReportId(reportId);
            report.setCitizenName(clean(request.getCitizenName()));
            report.setMobileNumber(clean(request.getMobileNumber()));
            report.setEmail(cleanOptional(request.getEmail()));
            report.setIssueCategory(category);
            report.setIssueTitle(clean(request.getIssueTitle()));
            report.setDescription(clean(request.getDescription()));
            report.setImagePath(storedFilename);
            report.setAddress(clean(request.getAddress()));
            report.setLocality(cleanOptional(request.getLocality()));
            report.setLatitude(request.getLatitude());
            report.setLongitude(request.getLongitude());
            report.setStatus(ReportStatus.PENDING);

            LocationReport saved = locationReportRepository.save(report);

            ReportStatusHistory history = new ReportStatusHistory();
            history.setReportId(saved.getReportId());
            history.setReportType(ReportType.LOCATION);
            history.setPreviousStatus(null);
            history.setNewStatus(ReportStatus.PENDING);
            history.setRemarks("Report submitted by citizen.");
            historyRepository.save(history);

            return new ReportResponse(
                    saved.getReportId(),
                    ReportType.LOCATION.name(),
                    saved.getIssueCategory().name(),
                    saved.getIssueCategory().getDisplayName(),
                    saved.getStatus().name(),
                    saved.getCreatedAt()
            );
        } catch (RuntimeException ex) {
            fileStorageService.deleteQuietly(storedFilename);
            throw ex;
        }
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private String cleanOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
