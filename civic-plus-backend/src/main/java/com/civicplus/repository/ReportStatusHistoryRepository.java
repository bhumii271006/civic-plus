package com.civicplus.repository;

import com.civicplus.entity.ReportStatusHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReportStatusHistoryRepository extends JpaRepository<ReportStatusHistory, Long> {

    List<ReportStatusHistory> findByReportIdOrderByCreatedAtAsc(String reportId);
}
