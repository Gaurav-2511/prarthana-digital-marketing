package com.prarthana.digitalmarketing.service.impl;

import com.prarthana.digitalmarketing.dto.request.ContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.request.ResetContactPageContentRequest;
import com.prarthana.digitalmarketing.dto.response.AdminContactPageContentResponse;
import com.prarthana.digitalmarketing.dto.response.ContactPageContentResponse;
import com.prarthana.digitalmarketing.entity.ContactPageContent;
import com.prarthana.digitalmarketing.exception.ResourceNotFoundException;
import com.prarthana.digitalmarketing.repository.ContactPageContentRepository;
import com.prarthana.digitalmarketing.service.ContactPageContentDefaults;
import com.prarthana.digitalmarketing.service.ContactPageContentService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContactPageContentServiceImpl implements ContactPageContentService {

    private static final String PAGE_KEY = "CONTACT";
    private final ContactPageContentRepository repository;

    public ContactPageContentServiceImpl(ContactPageContentRepository repository) {
        this.repository = repository;
    }

    @Override
    @Transactional(readOnly = true)
    public ContactPageContentResponse getPublishedContent() {
        ContactPageContent content = repository.findByPageKey(PAGE_KEY)
                .filter(pageContent -> Boolean.TRUE.equals(pageContent.getPublished()))
                .orElseThrow(() -> new ResourceNotFoundException("Published Contact page content not found"));
        return mapContent(content);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminContactPageContentResponse getAdminContent() {
        return mapAdminContent(findContent());
    }

    @Override
    @Transactional
    public AdminContactPageContentResponse updateContent(ContactPageContentRequest request) {
        ContactPageContent content = findContent();
        applyRequest(content, request);
        return mapAdminContent(repository.saveAndFlush(content));
    }

    @Override
    @Transactional
    public AdminContactPageContentResponse resetToDefaults(ResetContactPageContentRequest request) {
        ContactPageContent content = findContent();
        applyDefaults(content, ContactPageContentDefaults.createDefaultContent());
        return mapAdminContent(repository.saveAndFlush(content));
    }

    private ContactPageContent findContent() {
        return repository.findByPageKey(PAGE_KEY)
                .orElseThrow(() -> new ResourceNotFoundException("Contact page content has not been initialized"));
    }

    private void applyRequest(ContactPageContent content, ContactPageContentRequest request) {
        content.setHeroTag(request.getHeroTag().trim());
        content.setHeroHeading(request.getHeroHeading().trim());
        content.setHeroHeadingAccent(request.getHeroHeadingAccent().trim());
        content.setHeroDescription(request.getHeroDescription().trim());
        content.setPhoneNumber(trimOptional(request.getPhoneNumber()));
        content.setEmail(trimOptional(request.getEmail()));
        content.setAddress(trimOptional(request.getAddress()));
        content.setWorkingHours(trimOptional(request.getWorkingHours()));
        content.setContactInfoVisible(request.getContactInfoVisible());
        content.setWhatsappNumber(trimOptional(request.getWhatsappNumber()));
        content.setWhatsappButtonText(trimOptional(request.getWhatsappButtonText()));
        content.setWhatsappDefaultMessage(trimOptional(request.getWhatsappDefaultMessage()));
        content.setWhatsappEnabled(request.getWhatsappEnabled());
        content.setSupportingHeading(request.getSupportingHeading().trim());
        content.setSupportingDescription(request.getSupportingDescription().trim());
        content.setBottomCtaHeading(request.getBottomCtaHeading().trim());
        content.setBottomCtaDescription(request.getBottomCtaDescription().trim());
        content.setBottomCtaButtonText(request.getBottomCtaButtonText().trim());
        content.setBottomCtaVisible(request.getBottomCtaVisible());
        content.setPublished(request.getPublished());
    }

    private void applyDefaults(ContactPageContent target, ContactPageContent defaults) {
        target.setHeroTag(defaults.getHeroTag());
        target.setHeroHeading(defaults.getHeroHeading());
        target.setHeroHeadingAccent(defaults.getHeroHeadingAccent());
        target.setHeroDescription(defaults.getHeroDescription());
        target.setPhoneNumber(defaults.getPhoneNumber());
        target.setEmail(defaults.getEmail());
        target.setAddress(defaults.getAddress());
        target.setWorkingHours(defaults.getWorkingHours());
        target.setContactInfoVisible(defaults.getContactInfoVisible());
        target.setWhatsappNumber(defaults.getWhatsappNumber());
        target.setWhatsappButtonText(defaults.getWhatsappButtonText());
        target.setWhatsappDefaultMessage(defaults.getWhatsappDefaultMessage());
        target.setWhatsappEnabled(defaults.getWhatsappEnabled());
        target.setSupportingHeading(defaults.getSupportingHeading());
        target.setSupportingDescription(defaults.getSupportingDescription());
        target.setBottomCtaHeading(defaults.getBottomCtaHeading());
        target.setBottomCtaDescription(defaults.getBottomCtaDescription());
        target.setBottomCtaButtonText(defaults.getBottomCtaButtonText());
        target.setBottomCtaVisible(defaults.getBottomCtaVisible());
        target.setPublished(defaults.getPublished());
    }

    private AdminContactPageContentResponse mapAdminContent(ContactPageContent content) {
        return new AdminContactPageContentResponse(
                mapContent(content),
                content.getPublished(),
                content.getUpdatedAt()
        );
    }

    private ContactPageContentResponse mapContent(ContactPageContent content) {
        return new ContactPageContentResponse(
                content.getHeroTag(),
                content.getHeroHeading(),
                content.getHeroHeadingAccent(),
                content.getHeroDescription(),
                content.getPhoneNumber(),
                content.getEmail(),
                content.getAddress(),
                content.getWorkingHours(),
                content.getContactInfoVisible(),
                content.getWhatsappNumber(),
                content.getWhatsappButtonText(),
                content.getWhatsappDefaultMessage(),
                content.getWhatsappEnabled(),
                content.getSupportingHeading(),
                content.getSupportingDescription(),
                content.getBottomCtaHeading(),
                content.getBottomCtaDescription(),
                content.getBottomCtaButtonText(),
                content.getBottomCtaVisible()
        );
    }

    private String trimOptional(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
