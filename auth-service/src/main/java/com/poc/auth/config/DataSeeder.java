package com.poc.auth.config;

import com.poc.auth.entity.Role;
import com.poc.auth.entity.User;
import com.poc.auth.repository.RoleRepository;
import com.poc.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

/**
 * Seeds default roles and an initial admin user on first startup.
 * Runs only if the roles table is empty (i.e., fresh database).
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger LOG = LoggerFactory.getLogger(DataSeeder.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(RoleRepository roleRepository,
                      UserRepository userRepository,
                      PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        // Seed roles if they don't exist
        if (roleRepository.count() == 0) {
            Role adminRole = roleRepository.save(new Role("ROLE_ADMIN"));
            Role userRole = roleRepository.save(new Role("ROLE_USER"));
            LOG.info("Seeded roles: ROLE_ADMIN (id={}), ROLE_USER (id={})",
                    adminRole.getId(), userRole.getId());

            // Seed default admin user
            if (!userRepository.existsByUsername("admin")) {
                User admin = new User();
                admin.setUsername("admin");
                admin.setEmail("admin@poc.com");
                admin.setPassword(passwordEncoder.encode("admin123"));

                Set<Role> adminRoles = new HashSet<>();
                adminRoles.add(adminRole);
                adminRoles.add(userRole);
                admin.setRoles(adminRoles);

                userRepository.save(admin);
                LOG.info("Seeded default admin user: username='admin', password='admin123'");
            }
        } else {
            LOG.info("Roles already exist — skipping data seeding");
        }
    }
}
