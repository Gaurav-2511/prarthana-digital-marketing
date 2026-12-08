package com.prarthana.digitalmarketing.config;

import com.prarthana.digitalmarketing.repository.ContactPageContentRepository;
import com.prarthana.digitalmarketing.service.ContactPageContentDefaults;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ContactPageContentInitializer {

    @Bean
    CommandLineRunner initializeContactPageContent(ContactPageContentRepository repository) {
        return args -> {
            if (repository.existsByPageKey("CONTACT")) {
                return;
            }
            repository.save(ContactPageContentDefaults.createDefaultContent());
        };
    }
}
