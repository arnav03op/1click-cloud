package com.poc.resource.dto;

import java.math.BigDecimal;

public class BudgetDeductionResponse {

    private boolean success;
    private String message;
    private BigDecimal remainingBudget;

    public BudgetDeductionResponse() {
    }

    public BudgetDeductionResponse(boolean success, String message, BigDecimal remainingBudget) {
        this.success = success;
        this.message = message;
        this.remainingBudget = remainingBudget;
    }

    public boolean isSuccess() {
        return success;
    }

    public void setSuccess(boolean success) {
        this.success = success;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public BigDecimal getRemainingBudget() {
        return remainingBudget;
    }

    public void setRemainingBudget(BigDecimal remainingBudget) {
        this.remainingBudget = remainingBudget;
    }
}
