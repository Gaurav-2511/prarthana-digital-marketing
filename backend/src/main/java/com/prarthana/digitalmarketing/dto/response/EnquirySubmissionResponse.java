package com.prarthana.digitalmarketing.dto.response;

import com.prarthana.digitalmarketing.entity.Enquiry;
import java.time.LocalDateTime;

public class EnquirySubmissionResponse {

    private final Long id;
    private final String name;
    private final String email;
    private final String phone;
    private final String subject;
    private final String message;
    private final String status;
    private final LocalDateTime createdAt;
    private final LocalDateTime updatedAt;

    public EnquirySubmissionResponse(Enquiry enquiry) {
        this.id = enquiry.getId();
        this.name = enquiry.getName();
        this.email = enquiry.getEmail();
        this.phone = enquiry.getPhone();
        this.subject = enquiry.getSubject();
        this.message = enquiry.getMessage();
        this.status = enquiry.getStatus();
        this.createdAt = enquiry.getCreatedAt();
        this.updatedAt = enquiry.getUpdatedAt();
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getSubject() {
        return subject;
    }

    public String getMessage() {
        return message;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
