package com.poc.resource.repository;

import com.poc.resource.entity.CloudResource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface CloudResourceRepository extends JpaRepository<CloudResource, Long> {

    Page<CloudResource> findByTeamId(Long teamId, Pageable pageable);

    Page<CloudResource> findByStatus(String status, Pageable pageable);

    Page<CloudResource> findByType(String type, Pageable pageable);
}
