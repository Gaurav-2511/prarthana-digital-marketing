package com.prarthana.digitalmarketing.dto.response;

public record ContactPageContentResponse(
        String heroTag,
        String heroHeading,
        String heroHeadingAccent,
        String heroDescription,
        String phoneNumber,
        String email,
        String address,
        String workingHours,
        Boolean contactInfoVisible,
        String whatsappNumber,
        String whatsappButtonText,
        String whatsappDefaultMessage,
        Boolean whatsappEnabled,
        String supportingHeading,
        String supportingDescription,
        String bottomCtaHeading,
        String bottomCtaDescription,
        String bottomCtaButtonText,
        Boolean bottomCtaVisible
) {}
