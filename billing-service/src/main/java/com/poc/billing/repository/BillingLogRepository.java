package com.poc.billing.repository;

import com.poc.billing.entity.BillingLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BillingLogRepository extends JpaRepository<BillingLog, Long> {

    Page<BillingLog> findByTeamId(Long teamId, Pageable pageable);
}
