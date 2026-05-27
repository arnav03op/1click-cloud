package com.poc.billing.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.billing.dto.BudgetDeductionRequest;
import com.poc.billing.dto.BudgetDeductionResponse;
import com.poc.billing.dto.TeamBudgetRequest;
import com.poc.billing.entity.TeamBudget;
import com.poc.billing.service.BillingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(TeamBudgetController.class)
@AutoConfigureMockMvc(addFilters = false) // Bypassing security filters for controller logic testing
public class TeamBudgetControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private BillingService billingService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void createBudget_ReturnsCreated() throws Exception {
        TeamBudgetRequest request = new TeamBudgetRequest();
        request.setTeamName("Test Team");
        request.setTotalBudget(new BigDecimal("1000.00"));

        TeamBudget mockBudget = new TeamBudget();
        mockBudget.setId(1L);
        mockBudget.setTeamName("Test Team");
        mockBudget.setTotalBudget(new BigDecimal("1000.00"));

        when(billingService.createBudget(any(TeamBudgetRequest.class))).thenReturn(mockBudget);

        mockMvc.perform(post("/api/budgets")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.teamName").value("Test Team"));
    }

    @Test
    void deductBudget_ReturnsOk() throws Exception {
        BudgetDeductionRequest request = new BudgetDeductionRequest("Test Resource", new BigDecimal("50.00"));
        BudgetDeductionResponse response = new BudgetDeductionResponse(true, "Deducted 50.00 for resource Test Resource", new BigDecimal("950.00"));

        when(billingService.deductBudget(eq(1L), any(BudgetDeductionRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/budgets/1/deduct")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Deducted 50.00 for resource Test Resource"));
    }
}
