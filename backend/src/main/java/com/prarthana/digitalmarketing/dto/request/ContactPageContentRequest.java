package com.prarthana.digitalmarketing.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ContactPageContentRequest {

    private static final java.util.regex.Pattern WHATSAPP_NUMBER_PATTERN =
            java.util.regex.Pattern.compile("^[0-9]{7,15}$");
    private static final java.util.regex.Pattern HTML_MARKUP_PATTERN =
            java.util.regex.Pattern.compile("(?is)</?[a-z][a-z0-9:-]*(?:\\s+[^<>]*)?\\s*/?>|<!--|<!DOCTYPE\\s+html\\b");

    @NotBlank @Size(max = 150)
    private String heroTag;

    @NotBlank @Size(max = 200)
    private String heroHeading;

    @NotBlank @Size(max = 200)
    private String heroHeadingAccent;

    @NotBlank @Size(max = 2000)
    private String heroDescription;

    @Size(max = 20)
    @Pattern(regexp = "^\\s*$|^[0-9+()\\-\\s]{7,20}$")
    private String phoneNumber;

    @Email @Size(max = 180)
    private String email;

    @Size(max = 1000)
    private String address;

    @Size(max = 500)
    private String workingHours;

    @NotNull
    private Boolean contactInfoVisible;

    @Size(max = 15)
    @Pattern(regexp = "^$|^[0-9]{7,15}$")
    private String whatsappNumber;

    @Size(max = 100)
    private String whatsappButtonText;

    @Size(max = 1000)
    private String whatsappDefaultMessage;

    @NotNull
    private Boolean whatsappEnabled;

    @NotBlank @Size(max = 200)
    private String supportingHeading;

    @NotBlank @Size(max = 2000)
    private String supportingDescription;

    @NotBlank @Size(max = 200)
    private String bottomCtaHeading;

    @NotBlank @Size(max = 2000)
    private String bottomCtaDescription;

    @NotBlank @Size(max = 100)
    private String bottomCtaButtonText;

    @NotNull
    private Boolean bottomCtaVisible;

    @NotNull
    private Boolean published;

    @AssertTrue(message = "WhatsApp number, button text and message are required when WhatsApp is enabled")
    public boolean isWhatsappConfigurationValid() {
        return !Boolean.TRUE.equals(whatsappEnabled)
                || (hasText(whatsappNumber)
                && WHATSAPP_NUMBER_PATTERN.matcher(whatsappNumber).matches()
                && hasText(whatsappButtonText)
                && hasText(whatsappDefaultMessage));
    }

    @AssertTrue(message = "Content fields must not contain HTML markup")
    public boolean isPlainText() {
        return isPlainText(heroTag, heroHeading, heroHeadingAccent, heroDescription, phoneNumber,
                email, address, workingHours, whatsappNumber, whatsappButtonText,
                whatsappDefaultMessage, supportingHeading, supportingDescription,
                bottomCtaHeading, bottomCtaDescription, bottomCtaButtonText);
    }

    private boolean isPlainText(String... values) {
        for (String value : values) {
            if (value != null && HTML_MARKUP_PATTERN.matcher(value).find()) {
                return false;
            }
        }
        return true;
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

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
    public void setEmail(String email) { this.email = email == null || email.isBlank() ? null : email.trim(); }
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
}
