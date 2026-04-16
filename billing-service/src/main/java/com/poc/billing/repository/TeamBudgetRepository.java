package com.poc.billing.repository;

import com.poc.billing.entity.TeamBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TeamBudgetRepository extends JpaRepository<TeamBudget, Long> {

    Optional<TeamBudget> findByTeamName(String teamName);
}
