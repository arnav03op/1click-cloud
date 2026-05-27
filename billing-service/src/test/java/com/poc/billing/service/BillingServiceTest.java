package com.poc.billing.service;

import com.poc.billing.dto.BudgetDeductionRequest;
import com.poc.billing.dto.BudgetDeductionResponse;
import com.poc.billing.dto.TeamBudgetRequest;
import com.poc.billing.entity.BillingLog;
import com.poc.billing.entity.TeamBudget;
import com.poc.billing.repository.BillingLogRepository;
import com.poc.billing.repository.TeamBudgetRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class BillingServiceTest {

    @Mock
    private TeamBudgetRepository budgetRepository;

    @Mock
    private BillingLogRepository billingLogRepository;

    @InjectMocks
    private BillingService billingService;

    private TeamBudget mockBudget;

    @BeforeEach
    void setUp() {
        mockBudget = new TeamBudget();
        mockBudget.setId(1L);
        mockBudget.setTeamName("Test Team");
        mockBudget.setTotalBudget(new BigDecimal("1000.00"));
        mockBudget.setUsedBudget(new BigDecimal("100.00"));
    }

    @Test
    void createBudget_Success() {
        // Arrange
        TeamBudgetRequest request = new TeamBudgetRequest();
        request.setTeamName("Test Team");
        request.setTotalBudget(new BigDecimal("1000.00"));

        when(budgetRepository.save(any(TeamBudget.class))).thenReturn(mockBudget);

        // Act
        TeamBudget created = billingService.createBudget(request);

        // Assert
        assertNotNull(created);
        assertEquals("Test Team", created.getTeamName());
        assertEquals(new BigDecimal("1000.00"), created.getTotalBudget());
        verify(budgetRepository, times(1)).save(any(TeamBudget.class));
    }

    @Test
    void deductBudget_Success_UpdatesBudgetAndLogs() {
        // Arrange
        BudgetDeductionRequest request = new BudgetDeductionRequest("Test Resource", new BigDecimal("50.00"));

        when(budgetRepository.findById(1L)).thenReturn(Optional.of(mockBudget));
        when(budgetRepository.save(any(TeamBudget.class))).thenReturn(mockBudget);
        when(billingLogRepository.save(any(BillingLog.class))).thenReturn(new BillingLog());

        // Act
        BudgetDeductionResponse response = billingService.deductBudget(1L, request);

        // Assert
        assertNotNull(response);
        assertTrue(response.isSuccess());
        assertEquals("Deducted 50.00 for resource Test Resource", response.getMessage());
        
        // Check if used budget was updated correctly in the mock object
        assertEquals(new BigDecimal("150.00"), mockBudget.getUsedBudget());
        
        verify(budgetRepository, times(1)).save(mockBudget);
        verify(billingLogRepository, times(1)).save(any(BillingLog.class));
    }

    @Test
    void deductBudget_InsufficientFunds_ThrowsException() {
        // Arrange
        // Try to deduct more than remaining (remaining is 900)
        BudgetDeductionRequest request = new BudgetDeductionRequest("Expensive Resource", new BigDecimal("1000.00"));

        when(budgetRepository.findById(1L)).thenReturn(Optional.of(mockBudget));

        // Act & Assert
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> billingService.deductBudget(1L, request));
        assertTrue(ex.getMessage().contains("Insufficient budget"));
        
        verify(budgetRepository, never()).save(any());
        verify(billingLogRepository, never()).save(any());
    }

    @Test
    void deductBudget_TeamNotFound_ThrowsException() {
        // Arrange
        BudgetDeductionRequest request = new BudgetDeductionRequest("Test Resource", new BigDecimal("50.00"));
        when(budgetRepository.findById(99L)).thenReturn(Optional.empty());

        // Act & Assert
        assertThrows(EntityNotFoundException.class, () -> billingService.deductBudget(99L, request));
    }
}
