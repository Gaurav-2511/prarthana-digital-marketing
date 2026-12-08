package com.prarthana.digitalmarketing.service;

import com.prarthana.digitalmarketing.entity.ContactPageContent;

public final class ContactPageContentDefaults {

    private ContactPageContentDefaults() {}

    public static ContactPageContent createDefaultContent() {
        ContactPageContent content = new ContactPageContent();
        content.setHeroTag("GET IN TOUCH");
        content.setHeroHeading("Let's Start a Conversation.");
        content.setHeroHeadingAccent("Grow Your Business Online.");
        content.setHeroDescription("Have a project in mind or looking for digital marketing support? Get in touch with us. We'd love to hear about your goals and ideas.");
        content.setPhoneNumber(null);
        content.setEmail(null);
        content.setAddress(null);
        content.setWorkingHours(null);
        content.setContactInfoVisible(true);
        content.setWhatsappNumber("919527218040");
        content.setWhatsappButtonText("Start a WhatsApp Chat");
        content.setWhatsappDefaultMessage("Hello! I am interested in your digital marketing services. I would like to know more about your services.");
        content.setWhatsappEnabled(true);
        content.setSupportingHeading("Let's Connect");
        content.setSupportingDescription("Tell us what you're looking to achieve. Connect with us through WhatsApp or send us an enquiry.");
        content.setBottomCtaHeading("Your Next Big Idea Starts Here.");
        content.setBottomCtaDescription("Let's take the first step towards building your digital presence.");
        content.setBottomCtaButtonText("Explore Our Services");
        content.setBottomCtaVisible(true);
        content.setPublished(true);
        return content;
    }
}
