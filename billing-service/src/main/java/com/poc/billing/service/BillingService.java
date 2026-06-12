package com.poc.billing.service;

import com.poc.billing.dto.BudgetDeductionRequest;
import com.poc.billing.dto.BudgetDeductionResponse;
import com.poc.billing.dto.TeamBudgetRequest;
import com.poc.billing.entity.BillingLog;
import com.poc.billing.entity.TeamBudget;
import com.poc.billing.exception.InsufficientFundsException;
import com.poc.billing.repository.BillingLogRepository;
import com.poc.billing.repository.TeamBudgetRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.billing.config.RabbitMQConfig;
import com.poc.billing.model.ActivityEvent;

@Service
public class BillingService {

    private static final Logger LOG = LoggerFactory.getLogger(BillingService.class);

    private final TeamBudgetRepository budgetRepository;
    private final BillingLogRepository billingLogRepository;
    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;

    public BillingService(TeamBudgetRepository budgetRepository,
                          BillingLogRepository billingLogRepository,
                          RabbitTemplate rabbitTemplate,
                          ObjectMapper objectMapper) {
        this.budgetRepository = budgetRepository;
        this.billingLogRepository = billingLogRepository;
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    // ===================== Team Budget CRUD =====================

    @Transactional
    public TeamBudget createBudget(TeamBudgetRequest request) {
        TeamBudget budget = new TeamBudget();
        budget.setTeamName(request.getTeamName());
        budget.setTotalBudget(request.getTotalBudget());
        budget.setUsedBudget(BigDecimal.ZERO);

        TeamBudget saved = budgetRepository.save(budget);
        LOG.info("Created budget for team '{}' with total=${}", saved.getTeamName(), saved.getTotalBudget());

        try {
            ActivityEvent event = new ActivityEvent("BUDGET_CREATED", "Budget for " + saved.getTeamName(), saved.getId());
            String jsonMessage = objectMapper.writeValueAsString(event);
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, jsonMessage);
            LOG.info("Published BUDGET_CREATED event to RabbitMQ for team '{}'", saved.getTeamName());
        } catch (Exception e) {
            LOG.error("Failed to publish RabbitMQ event", e);
        }

        return saved;
    }

    @Transactional(readOnly = true)
    public Page<TeamBudget> getAllBudgets(Pageable pageable) {
        return budgetRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public TeamBudget getBudgetById(Long id) {
        return budgetRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Team budget not found with id: " + id));
    }

    // ===================== Budget Deduction =====================

    /**
     * Deducts the specified amount from the team's budget.
     * Throws InsufficientFundsException (400) if remaining budget < amount.
     */
    @Transactional
    public BudgetDeductionResponse deductBudget(Long teamId, BudgetDeductionRequest request) {
        TeamBudget budget = budgetRepository.findById(teamId)
                .orElseThrow(() -> new EntityNotFoundException("Team budget not found with id: " + teamId));

        BigDecimal remaining = budget.getRemainingBudget();
        BigDecimal amount = request.getAmount();

        LOG.info("Deduction request: team='{}' (id={}), resource='{}', amount=${}, remaining=${}",
                budget.getTeamName(), teamId, request.getResourceName(), amount, remaining);

        if (remaining.compareTo(amount) < 0) {
            LOG.error("INSUFFICIENT FUNDS: team='{}' (id={}), requested=${}, available=${}",
                    budget.getTeamName(), teamId, amount, remaining);
            throw new InsufficientFundsException(
                    "Insufficient funds for team '" + budget.getTeamName() +
                    "'. Requested: $" + amount + ", Available: $" + remaining);
        }

        // Update used budget
        budget.setUsedBudget(budget.getUsedBudget().add(amount));
        budgetRepository.save(budget);

        // Create billing log
        BillingLog log = new BillingLog();
        log.setTeamId(teamId);
        log.setResourceName(request.getResourceName());
        log.setAmount(amount);
        log.setAction("DEDUCTION");
        billingLogRepository.save(log);

        LOG.info("Deduction successful: team='{}', amount=${}, new remaining=${}",
                budget.getTeamName(), amount, budget.getRemainingBudget());

        return new BudgetDeductionResponse(
                true,
                "Budget deducted successfully",
                budget.getRemainingBudget());
    }

    // ===================== Billing Logs =====================

    @Transactional(readOnly = true)
    public Page<BillingLog> getAllBillingLogs(Pageable pageable) {
        return billingLogRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public Page<BillingLog> getBillingLogsByTeam(Long teamId, Pageable pageable) {
        return billingLogRepository.findByTeamId(teamId, pageable);
    }
}
