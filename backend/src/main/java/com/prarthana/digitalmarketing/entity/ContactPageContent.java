package com.prarthana.digitalmarketing.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

@Entity
@Table(name = "contact_page_content")
public class ContactPageContent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String pageKey = "CONTACT";

    @Column(nullable = false, length = 150)
    private String heroTag;

    @Column(nullable = false, length = 200)
    private String heroHeading;

    @Column(nullable = false, length = 200)
    private String heroHeadingAccent;

    @Column(nullable = false, length = 2000, columnDefinition = "TEXT")
    private String heroDescription;

    @Column(length = 20)
    private String phoneNumber;

    @Column(length = 180)
    private String email;

    @Column(length = 1000, columnDefinition = "TEXT")
    private String address;

    @Column(length = 500)
    private String workingHours;

    @Column(nullable = false)
    private Boolean contactInfoVisible = true;

    @Column(length = 15)
    private String whatsappNumber;

    @Column(length = 100)
    private String whatsappButtonText;

    @Column(length = 1000, columnDefinition = "TEXT")
    private String whatsappDefaultMessage;

    @Column(nullable = false)
    private Boolean whatsappEnabled = true;

    @Column(nullable = false, length = 200)
    private String supportingHeading;

    @Column(nullable = false, length = 2000, columnDefinition = "TEXT")
    private String supportingDescription;

    @Column(nullable = false, length = 200)
    private String bottomCtaHeading;

    @Column(nullable = false, length = 2000, columnDefinition = "TEXT")
    private String bottomCtaDescription;

    @Column(nullable = false, length = 100)
    private String bottomCtaButtonText;

    @Column(nullable = false)
    private Boolean bottomCtaVisible = true;

    @Column(nullable = false)
    private Boolean published = true;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getPageKey() { return pageKey; }
    public String getHeroTag() { return heroTag; }
    public void setHeroTag(String heroTag) { this.heroTag = heroTag; }
    public String getHeroHeading() { return heroHeading; }
    public void setHeroHeading(String heroHeading) { this.heroHeading = heroHeading; }
    public String getHeroHeadingAccent() { return heroHeadingAccent; }
    public void setHeroHeadingAccent(String heroHeadingAccent) { this.heroHeadingAccent = heroHeadingAccent; }
    public String getHeroDescription() { return heroDescription; }
    public void setHeroDescription(String heroDescription) { this.heroDescription = heroDescription; }
    public String getPhoneNumber() { return phoneNumber; }
    public void setPhoneNumber(String phoneNumber) { this.phoneNumber = phoneNumber; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getWorkingHours() { return workingHours; }
    public void setWorkingHours(String workingHours) { this.workingHours = workingHours; }
    public Boolean getContactInfoVisible() { return contactInfoVisible; }
    public void setContactInfoVisible(Boolean contactInfoVisible) { this.contactInfoVisible = contactInfoVisible; }
    public String getWhatsappNumber() { return whatsappNumber; }
    public void setWhatsappNumber(String whatsappNumber) { this.whatsappNumber = whatsappNumber; }
    public String getWhatsappButtonText() { return whatsappButtonText; }
    public void setWhatsappButtonText(String whatsappButtonText) { this.whatsappButtonText = whatsappButtonText; }
    public String getWhatsappDefaultMessage() { return whatsappDefaultMessage; }
    public void setWhatsappDefaultMessage(String whatsappDefaultMessage) { this.whatsappDefaultMessage = whatsappDefaultMessage; }
    public Boolean getWhatsappEnabled() { return whatsappEnabled; }
    public void setWhatsappEnabled(Boolean whatsappEnabled) { this.whatsappEnabled = whatsappEnabled; }
    public String getSupportingHeading() { return supportingHeading; }
    public void setSupportingHeading(String supportingHeading) { this.supportingHeading = supportingHeading; }
    public String getSupportingDescription() { return supportingDescription; }
    public void setSupportingDescription(String supportingDescription) { this.supportingDescription = supportingDescription; }
    public String getBottomCtaHeading() { return bottomCtaHeading; }
    public void setBottomCtaHeading(String bottomCtaHeading) { this.bottomCtaHeading = bottomCtaHeading; }
    public String getBottomCtaDescription() { return bottomCtaDescription; }
    public void setBottomCtaDescription(String bottomCtaDescription) { this.bottomCtaDescription = bottomCtaDescription; }
    public String getBottomCtaButtonText() { return bottomCtaButtonText; }
    public void setBottomCtaButtonText(String bottomCtaButtonText) { this.bottomCtaButtonText = bottomCtaButtonText; }
    public Boolean getBottomCtaVisible() { return bottomCtaVisible; }
    public void setBottomCtaVisible(Boolean bottomCtaVisible) { this.bottomCtaVisible = bottomCtaVisible; }
    public Boolean getPublished() { return published; }
    public void setPublished(Boolean published) { this.published = published; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
