package com.poc.resource.service;

import com.poc.resource.dto.BudgetDeductionRequest;
import com.poc.resource.dto.BudgetDeductionResponse;
import com.poc.resource.dto.ResourceRequest;
import com.poc.resource.entity.CloudResource;
import com.poc.resource.exception.InsufficientFundsException;
import com.poc.resource.feign.BillingServiceClient;
import com.poc.resource.repository.CloudResourceRepository;
import feign.FeignException;
import feign.Request;
import feign.RequestTemplate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ResourceServiceTest {

    @Mock
    private CloudResourceRepository resourceRepository;

    @Mock
    private BillingServiceClient billingServiceClient;

    @InjectMocks
    private ResourceService resourceService;

    private CloudResource mockResource;
    private ResourceRequest mockRequest;

    @BeforeEach
    void setUp() {
        mockRequest = new ResourceRequest();
        mockRequest.setName("TestVM");
        mockRequest.setType("VM");
        mockRequest.setTeamId(1L);
        mockRequest.setCostPerHour(new BigDecimal("20.00"));

        mockResource = new CloudResource();
        mockResource.setId(10L);
        mockResource.setName("TestVM");
        mockResource.setType("VM");
        mockResource.setTeamId(1L);
        mockResource.setCostPerHour(new BigDecimal("20.00"));
        mockResource.setStatus("ACTIVE");
    }

    @Test
    void createResource_Success() {
        // Arrange
        when(resourceRepository.save(any(CloudResource.class))).thenReturn(mockResource);
        when(billingServiceClient.deductBudget(eq(1L), any(BudgetDeductionRequest.class)))
                .thenReturn(new BudgetDeductionResponse(true, "Deducted successfully", new BigDecimal("980.00")));

        // Act
        CloudResource created = resourceService.createResource(mockRequest);

        // Assert
        assertNotNull(created);
        assertEquals(10L, created.getId());
        assertEquals("TestVM", created.getName());
        verify(resourceRepository, times(1)).save(any(CloudResource.class));
        verify(billingServiceClient, times(1)).deductBudget(eq(1L), any(BudgetDeductionRequest.class));
    }

    @Test
    void createResource_BillingFails_ThrowsExceptionAndRollsBack() {
        // Arrange
        when(resourceRepository.save(any(CloudResource.class))).thenReturn(mockResource);

        Request request = Request.create(Request.HttpMethod.POST, "/api/budgets/1/deduct",
                new HashMap<>(), null, new RequestTemplate());
                
        FeignException.BadRequest badRequestException = new FeignException.BadRequest(
                "Bad Request", request, "{\"error\":\"Insufficient funds\"}".getBytes(StandardCharsets.UTF_8), null);

        when(billingServiceClient.deductBudget(eq(1L), any(BudgetDeductionRequest.class)))
                .thenThrow(badRequestException);

        // Act & Assert
        InsufficientFundsException ex = assertThrows(InsufficientFundsException.class, 
                () -> resourceService.createResource(mockRequest));
                
        assertTrue(ex.getMessage().contains("Insufficient budget for team 1"));
        
        verify(resourceRepository, times(1)).save(any(CloudResource.class)); // Saved once before feign call
        verify(billingServiceClient, times(1)).deductBudget(eq(1L), any(BudgetDeductionRequest.class));
        // Note: The actual rollback is managed by Spring's @Transactional proxy, 
        // which catches this exception. We are verifying the exception is thrown correctly.
    }
}
