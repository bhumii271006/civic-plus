package com.civicplus.repository;

import com.civicplus.entity.AnimalReport;
import com.civicplus.enums.AnimalCategory;
import com.civicplus.enums.ReportStatus;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnimalReportRepository extends JpaRepository<AnimalReport, Long> {

    Optional<AnimalReport> findByReportId(String reportId);

    boolean existsByReportId(String reportId);

    long countByStatus(ReportStatus status);

    @Query("SELECT r.status, COUNT(r) FROM AnimalReport r GROUP BY r.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT r.animalCategory, COUNT(r) FROM AnimalReport r GROUP BY r.animalCategory")
    List<Object[]> countGroupedByCategory();

    @Query("SELECT r.createdAt FROM AnimalReport r WHERE r.createdAt >= :fromDate")
    List<LocalDateTime> findCreatedAtSince(@Param("fromDate") LocalDateTime fromDate);

    @Query("SELECT r FROM AnimalReport r WHERE " +
            "(:search IS NULL OR LOWER(r.reportId) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(r.citizenName) LIKE LOWER(CONCAT('%', :search, '%'))) " +
            "AND (:category IS NULL OR r.animalCategory = :category) " +
            "AND (:status IS NULL OR r.status = :status) " +
            "AND (:fromDate IS NULL OR r.createdAt >= :fromDate) " +
            "AND (:toDate IS NULL OR r.createdAt <= :toDate) " +
            "ORDER BY r.createdAt DESC")
    List<AnimalReport> filterReports(
            @Param("search") String search,
            @Param("category") AnimalCategory category,
            @Param("status") ReportStatus status,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate);

    List<AnimalReport> findTop10ByOrderByCreatedAtDesc();

    List<AnimalReport> findByCreatedAtGreaterThanEqualOrderByCreatedAtAsc(LocalDateTime fromDate);
}
