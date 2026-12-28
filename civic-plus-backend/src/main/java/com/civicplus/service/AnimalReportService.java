package com.civicplus.service;

import com.civicplus.dto.AnimalReportRequest;
import com.civicplus.dto.ReportResponse;
import com.civicplus.entity.AnimalReport;
import com.civicplus.entity.ReportStatusHistory;
import com.civicplus.enums.AnimalCategory;
import com.civicplus.enums.ReportStatus;
import com.civicplus.enums.ReportType;
import com.civicplus.exception.BadRequestException;
import com.civicplus.repository.AnimalReportRepository;
import com.civicplus.repository.ReportStatusHistoryRepository;
import com.civicplus.util.ReportIdGenerator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AnimalReportService {

    private final AnimalReportRepository animalReportRepository;
    private final ReportStatusHistoryRepository historyRepository;
    private final FileStorageService fileStorageService;
    private final ReportIdGenerator reportIdGenerator;

    public AnimalReportService(
            AnimalReportRepository animalReportRepository,
            ReportStatusHistoryRepository historyRepository,
            FileStorageService fileStorageService,
            ReportIdGenerator reportIdGenerator) {
        this.animalReportRepository = animalReportRepository;
        this.historyRepository = historyRepository;
        this.fileStorageService = fileStorageService;
        this.reportIdGenerator = reportIdGenerator;
    }

    @Transactional
    public ReportResponse submitReport(AnimalReportRequest request, MultipartFile image) {
        AnimalCategory category;
        try {
            category = AnimalCategory.fromValue(request.getAnimalCategory());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException(ex.getMessage());
        }

        String storedFilename = fileStorageService.storeImage(image);
        try {
            String reportId = reportIdGenerator.generate(ReportType.ANIMAL);

            AnimalReport report = new AnimalReport();
            report.setReportId(reportId);
            report.setCitizenName(clean(request.getCitizenName()));
            report.setMobileNumber(clean(request.getMobileNumber()));
            report.setEmail(cleanOptional(request.getEmail()));
            report.setAnimalCategory(category);
            report.setAnimalType(cleanOptional(request.getAnimalType()));
            report.setDescription(clean(request.getDescription()));
            report.setImagePath(storedFilename);
            report.setAddress(clean(request.getAddress()));
            report.setLatitude(request.getLatitude());
            report.setLongitude(request.getLongitude());
            report.setStatus(ReportStatus.PENDING);

            AnimalReport saved = animalReportRepository.save(report);

            ReportStatusHistory history = new ReportStatusHistory();
            history.setReportId(saved.getReportId());
            history.setReportType(ReportType.ANIMAL);
            history.setPreviousStatus(null);
            history.setNewStatus(ReportStatus.PENDING);
            history.setRemarks("Report submitted by citizen.");
            historyRepository.save(history);

            return new ReportResponse(
                    saved.getReportId(),
                    ReportType.ANIMAL.name(),
                    saved.getAnimalCategory().name(),
                    saved.getAnimalCategory().getDisplayName(),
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
