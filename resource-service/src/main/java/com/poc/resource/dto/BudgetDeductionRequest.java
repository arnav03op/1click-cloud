package com.poc.resource.dto;

import java.math.BigDecimal;

public class BudgetDeductionRequest {

    private String resourceName;
    private BigDecimal amount;

    public BudgetDeductionRequest() {
    }

    public BudgetDeductionRequest(String resourceName, BigDecimal amount) {
        this.resourceName = resourceName;
        this.amount = amount;
    }

    public String getResourceName() {
        return resourceName;
    }

    public void setResourceName(String resourceName) {
        this.resourceName = resourceName;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }
}
