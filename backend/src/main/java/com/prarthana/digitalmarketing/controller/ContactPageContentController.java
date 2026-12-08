package com.prarthana.digitalmarketing.controller;

import com.prarthana.digitalmarketing.dto.request.ContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.request.ResetContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.response.AdminContactPageContentResponse;
import com.prarthana.digitalmarketing.dto.response.ContactPageContentResponse;
import com.prarthana.digitalmarketing.service.ContactPageContentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ContactPageContentController {

    private final ContactPageContentService service;

    public ContactPageContentController(ContactPageContentService service) {
        this.service = service;
    }

    @GetMapping("/api/content/contact")
    public ResponseEntity<ContactPageContentResponse> getPublishedContent() {
        return ResponseEntity.ok(service.getPublishedContent());
    }

    @GetMapping("/api/admin/content/contact")
    public ResponseEntity<AdminContactPageContentResponse> getAdminContent() {
        return ResponseEntity.ok(service.getAdminContent());
    }

    @PutMapping("/api/admin/content/contact")
    public ResponseEntity<AdminContactPageContentResponse> updateContent(
            @Valid @RequestBody ContactPageContentRequest request) {
        return ResponseEntity.ok(service.updateContent(request));
    }

    @PostMapping("/api/admin/content/contact/reset")
    public ResponseEntity<AdminContactPageContentResponse> resetToDefaults(
            @Valid @RequestBody ResetContactPageContentRequest request) {
        return ResponseEntity.ok(service.resetToDefaults(request));
    }
}
