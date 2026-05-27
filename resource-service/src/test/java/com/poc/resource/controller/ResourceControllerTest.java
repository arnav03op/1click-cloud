package com.poc.resource.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.poc.resource.dto.ResourceRequest;
import com.poc.resource.entity.CloudResource;
import com.poc.resource.service.ResourceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(ResourceController.class)
@AutoConfigureMockMvc(addFilters = false) // Bypass security filters to focus on controller logic
public class ResourceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ResourceService resourceService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void createResource_ReturnsCreated() throws Exception {
        ResourceRequest request = new ResourceRequest();
        request.setName("TestVM");
        request.setType("VM");
        request.setTeamId(1L);
        request.setCostPerHour(new BigDecimal("20.00"));

        CloudResource mockResource = new CloudResource();
        mockResource.setId(10L);
        mockResource.setName("TestVM");
        mockResource.setType("VM");
        mockResource.setTeamId(1L);
        mockResource.setCostPerHour(new BigDecimal("20.00"));
        mockResource.setStatus("ACTIVE");

        when(resourceService.createResource(any(ResourceRequest.class))).thenReturn(mockResource);

        mockMvc.perform(post("/api/resources")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.name").value("TestVM"))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }
}
