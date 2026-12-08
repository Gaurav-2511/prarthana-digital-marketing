package com.prarthana.digitalmarketing.service;

import com.prarthana.digitalmarketing.dto.request.ContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.request.ResetContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.response.AdminContactPageContentResponse;
import com.prarthana.digitalmarketing.dto.response.ContactPageContentResponse;

public interface ContactPageContentService {
    ContactPageContentResponse getPublishedContent();
    AdminContactPageContentResponse getAdminContent();
    AdminContactPageContentResponse updateContent(ContactPageContentRequest request);
    AdminContactPageContentResponse resetToDefaults(ResetContactPageContentRequest request);
}
