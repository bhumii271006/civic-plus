package com.civicplus.repository;

import com.civicplus.entity.LocationReport;
import com.civicplus.enums.LocationIssueCategory;
import com.civicplus.enums.ReportStatus;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LocationReportRepository extends JpaRepository<LocationReport, Long> {

    Optional<LocationReport> findByReportId(String reportId);

    boolean existsByReportId(String reportId);

    long countByStatus(ReportStatus status);

    @Query("SELECT r.status, COUNT(r) FROM LocationReport r GROUP BY r.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT r.issueCategory, COUNT(r) FROM LocationReport r GROUP BY r.issueCategory")
    List<Object[]> countGroupedByCategory();

    @Query("SELECT r.createdAt FROM LocationReport r WHERE r.createdAt >= :fromDate")
    List<LocalDateTime> findCreatedAtSince(@Param("fromDate") LocalDateTime fromDate);

    @Query("SELECT r FROM LocationReport r WHERE " +
            "(:search IS NULL OR LOWER(r.reportId) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(r.citizenName) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(r.issueTitle) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:category IS NULL OR r.issueCategory = :category) " +
            "AND (:status IS NULL OR r.status = :status) " +
            "AND (:fromDate IS NULL OR r.createdAt >= :fromDate) " +
            "AND (:toDate IS NULL OR r.createdAt <= :toDate) " +
            "ORDER BY r.createdAt DESC")
    List<LocationReport> filterReports(
            @Param("search") String search,
            @Param("category") LocationIssueCategory category,
            @Param("status") ReportStatus status,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate);

    List<LocationReport> findTop10ByOrderByCreatedAtDesc();

    List<LocationReport> findByCreatedAtGreaterThanEqualOrderByCreatedAtAsc(LocalDateTime fromDate);
}
