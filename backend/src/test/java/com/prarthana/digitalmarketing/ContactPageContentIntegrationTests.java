package com.prarthana.digitalmarketing;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.prarthana.digitalmarketing.entity.Enquiry;
import com.prarthana.digitalmarketing.entity.Portfolio;
import com.prarthana.digitalmarketing.entity.Service;
import com.prarthana.digitalmarketing.entity.ContactPageContent;
import com.prarthana.digitalmarketing.repository.ContactPageContentRepository;
import com.prarthana.digitalmarketing.repository.EnquiryRepository;
import com.prarthana.digitalmarketing.repository.PortfolioRepository;
import com.prarthana.digitalmarketing.repository.ServiceRepository;
import jakarta.persistence.EntityManager;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.boot.CommandLineRunner;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ContactPageContentIntegrationTests {

    private static final String CONTACT_ADMIN_PATH = "/api/admin/content/contact";
    private static final String CONTACT_PUBLIC_PATH = "/api/content/contact";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ContactPageContentRepository contactRepository;

    @Autowired
    private EnquiryRepository enquiryRepository;

    @Autowired
    private ServiceRepository serviceRepository;

    @Autowired
    private PortfolioRepository portfolioRepository;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void publicGetReturnsPublishedContentWithoutAdminMetadata() throws Exception {
        mockMvc.perform(get(CONTACT_PUBLIC_PATH))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroTag").value("GET IN TOUCH"))
                .andExpect(jsonPath("$.id").doesNotExist())
                .andExpect(jsonPath("$.pageKey").doesNotExist())
                .andExpect(jsonPath("$.published").doesNotExist())
                .andExpect(jsonPath("$.updatedAt").doesNotExist());
    }

    @Test
    void adminEndpointsRequireAdminRole() throws Exception {
        mockMvc.perform(get(CONTACT_ADMIN_PATH))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get(CONTACT_ADMIN_PATH).header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get(CONTACT_ADMIN_PATH).header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk());

        mockMvc.perform(put(CONTACT_ADMIN_PATH))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put(CONTACT_ADMIN_PATH)
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post(CONTACT_ADMIN_PATH + "/reset"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post(CONTACT_ADMIN_PATH + "/reset")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
    }

    @Test
    void unpublishedContentIsHiddenFromPublicAndAvailableAfterRepublishing() throws Exception {
        ContactPageContent content = contactContent();
        content.setPublished(false);
        contactRepository.saveAndFlush(content);

        mockMvc.perform(get(CONTACT_PUBLIC_PATH))
                .andExpect(status().isNotFound());

        content.setPublished(true);
        contactRepository.saveAndFlush(content);
        mockMvc.perform(get(CONTACT_PUBLIC_PATH))
                .andExpect(status().isOk());
    }

    @Test
    void updateValidatesFieldsAndPersistsNormalizedOptionalPhoneAndPlainText() throws Exception {
        Map<String, Object> request = validContactRequest();
        request.put("heroDescription", "Growth of 2 < 3 and 5 > 4 is plain text.");

        for (Object optionalPhone : new Object[] { null, "", "   " }) {
            request.put("phoneNumber", optionalPhone);
            putContact(request)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content.phoneNumber").value(nullValue()))
                    .andExpect(jsonPath("$.content.heroDescription").value(request.get("heroDescription")));
        }

        request.put("phoneNumber", "+1 555 123 4567");
        putContact(request)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.phoneNumber").value("+1 555 123 4567"));

        ContactPageContent saved = contactContent();
        org.junit.jupiter.api.Assertions.assertEquals("+1 555 123 4567", saved.getPhoneNumber());
        org.junit.jupiter.api.Assertions.assertEquals(request.get("heroDescription"), saved.getHeroDescription());
    }

    @Test
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    void adminUpdateIsCommittedAndVisibleInFreshPersistenceContext() throws Exception {
        ContactPageContent original = readContactInFreshTransaction();
        Map<String, Object> originalRequest = contactRequest(original);
        Map<String, Object> updatedRequest = new LinkedHashMap<>(originalRequest);
        updatedRequest.put("heroHeading", "Committed integration-test heading");

        try {
            putContact(updatedRequest)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content.heroHeading")
                            .value("Committed integration-test heading"));

            ContactPageContent reloaded = readContactInFreshTransaction();
            org.junit.jupiter.api.Assertions.assertEquals(original.getId(), reloaded.getId());
            org.junit.jupiter.api.Assertions.assertEquals(
                    "Committed integration-test heading", reloaded.getHeroHeading());
            org.junit.jupiter.api.Assertions.assertEquals(
                    original.getWhatsappDefaultMessage(), reloaded.getWhatsappDefaultMessage());
        } finally {
            putContact(originalRequest).andExpect(status().isOk());
        }
    }

    @Test
    void validationErrorsIncludeFieldNameAndActualHtmlTagsAreRejected() throws Exception {
        Map<String, Object> missingPublished = validContactRequest();
        missingPublished.remove("published");
        putContact(missingPublished)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("published:")));

        Map<String, Object> markup = validContactRequest();
        markup.put("heroDescription", "Grow <strong>online</strong>");
        putContact(markup)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("plainText:")));
    }

    @Test
    void resetRequiresConfirmationAndRestoresDefaultsInPlace() throws Exception {
        Map<String, Object> changed = validContactRequest();
        changed.put("heroHeading", "Changed heading");
        putContact(changed).andExpect(status().isOk());

        mockMvc.perform(post(CONTACT_ADMIN_PATH + "/reset")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"confirmReset\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("confirmReset:")));

        Long originalId = contactContent().getId();
        mockMvc.perform(post(CONTACT_ADMIN_PATH + "/reset")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"confirmReset\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.heroHeading").value("Let's Start a Conversation."))
                .andExpect(jsonPath("$.published").value(true));

        org.junit.jupiter.api.Assertions.assertEquals(originalId, contactContent().getId());
    }

    @Test
    void initializerPreservesExistingEditsAndInsertsDefaultsWhenMissing() throws Exception {
        ContactPageContent content = contactContent();
        content.setHeroHeading("Admin edit");
        contactRepository.saveAndFlush(content);

        CommandLineRunner initializer = applicationContext.getBean(
                "initializeContactPageContent", CommandLineRunner.class);
        initializer.run(new String[0]);
        org.junit.jupiter.api.Assertions.assertEquals("Admin edit", contactContent().getHeroHeading());

        contactRepository.delete(content);
        contactRepository.flush();
        initializer.run(new String[0]);
        org.junit.jupiter.api.Assertions.assertEquals(
                "Let's Start a Conversation.", contactContent().getHeroHeading());
    }

    @Test
    void existingEnquiryServicesAndPortfolioRoutesKeepTheirAccessRules() throws Exception {
        serviceRepository.saveAndFlush(service("Active service", "test-active-service", true, 0));
        serviceRepository.saveAndFlush(service("Inactive service", "test-inactive-service", false, 1));
        mockMvc.perform(get("/api/services/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].slug").value("test-active-service"));

        mockMvc.perform(post("/api/services")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString(":")));
        mockMvc.perform(post("/api/portfolios")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString(":")));

        mockMvc.perform(get("/api/services"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/services")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/services")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        portfolioRepository.saveAndFlush(portfolio(
                "Active featured portfolio", "test-active-featured", true, true, 0));
        portfolioRepository.saveAndFlush(portfolio(
                "Active standard portfolio", "test-active-standard", true, false, 1));
        portfolioRepository.saveAndFlush(portfolio(
                "Inactive featured portfolio", "test-inactive-featured", false, true, 2));
        mockMvc.perform(get("/api/portfolios/active"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].slug").value("test-active-featured"));
        mockMvc.perform(get("/api/portfolios/featured"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].slug").value("test-active-featured"));
        mockMvc.perform(get("/api/portfolios"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/portfolios")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/portfolios")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        String enquiry = "{\"name\":\"Test User\",\"email\":\"test@example.test\","
                + "\"phone\":\"+1 555 123 4567\",\"subject\":\"Test\","
                + "\"message\":\"Integration test\"}";
        mockMvc.perform(post("/api/enquiries")
                        .contentType(APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message", containsString(":")));
        MvcResult createdEnquiry = mockMvc.perform(post("/api/enquiries")
                        .contentType(APPLICATION_JSON)
                        .content(enquiry))
                .andExpect(status().isCreated())
                .andReturn();
        String responseBody = createdEnquiry.getResponse().getContentAsString();
        Long enquiryId = Long.valueOf(responseBody.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));

        mockMvc.perform(get("/api/enquiries"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/enquiries")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/enquiries")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/enquiries/" + enquiryId + "/status")
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/enquiries/" + enquiryId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/enquiries/" + enquiryId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));
        mockMvc.perform(delete("/api/enquiries/" + enquiryId))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/enquiries/" + enquiryId)
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/enquiries/" + enquiryId)
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isNoContent());
    }

    @Test
    void unreadEnquiryTrackingIsAdminOnlyIndependentAndCountedOnDashboard() throws Exception {
        Long firstEnquiryId = submitEnquiry("First test user");
        Long secondEnquiryId = submitEnquiry("Second test user");
        Long thirdEnquiryId = submitEnquiry("Third test user");

        Enquiry firstEnquiry = enquiryRepository.findById(firstEnquiryId).orElseThrow();
        org.junit.jupiter.api.Assertions.assertNull(firstEnquiry.getReadAt());
        org.junit.jupiter.api.Assertions.assertEquals("NEW", firstEnquiry.getStatus());

        mockMvc.perform(get("/api/enquiries")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].readAt").value(nullValue()));
        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEnquiries").value(3))
                .andExpect(jsonPath("$.newEnquiries").value(3))
                .andExpect(jsonPath("$.inProgressEnquiries").exists())
                .andExpect(jsonPath("$.resolvedEnquiries").exists())
                .andExpect(jsonPath("$.unreadEnquiries").value(3));

        mockMvc.perform(put("/api/enquiries/" + firstEnquiryId + "/read"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/enquiries/" + firstEnquiryId + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("USER")))
                .andExpect(status().isForbidden());

        MvcResult firstRead = mockMvc.perform(
                        put("/api/enquiries/" + firstEnquiryId + "/read")
                                .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.readAt").isNotEmpty())
                .andReturn();
        LocalDateTime firstReadAt = enquiryRepository.findById(firstEnquiryId)
                .orElseThrow()
                .getReadAt();
        org.junit.jupiter.api.Assertions.assertNotNull(firstReadAt);
        String firstReadTimestamp = jsonStringField(
                firstRead.getResponse().getContentAsString(), "readAt");
        org.junit.jupiter.api.Assertions.assertEquals(
                firstReadAt, LocalDateTime.parse(firstReadTimestamp));

        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadEnquiries").value(2));

        MvcResult repeatedRead = mockMvc.perform(put("/api/enquiries/" + firstEnquiryId + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readAt").isNotEmpty())
                .andReturn();
        org.junit.jupiter.api.Assertions.assertEquals(
                firstReadTimestamp,
                jsonStringField(repeatedRead.getResponse().getContentAsString(), "readAt"));
        org.junit.jupiter.api.Assertions.assertEquals(
                firstReadAt,
                enquiryRepository.findById(firstEnquiryId).orElseThrow().getReadAt());

        mockMvc.perform(put("/api/enquiries/" + secondEnquiryId + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NEW"));
        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadEnquiries").value(1));

        mockMvc.perform(put("/api/enquiries/" + thirdEnquiryId + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadEnquiries").value(0));

        mockMvc.perform(put("/api/enquiries/999999/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message", containsString("Enquiry not found")));
    }

    @Test
    void unreadCountIncludesEveryStatusAndStatusChangesDoNotMarkRead() throws Exception {
        Long newEnquiryId = submitEnquiry("New status user");
        Long inProgressEnquiryId = submitEnquiry("In progress status user");
        Long resolvedEnquiryId = submitEnquiry("Resolved status user");

        mockMvc.perform(put("/api/enquiries/" + inProgressEnquiryId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.readAt").value(nullValue()));
        mockMvc.perform(put("/api/enquiries/" + resolvedEnquiryId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.readAt").value(nullValue()));

        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.newEnquiries").value(1))
                .andExpect(jsonPath("$.inProgressEnquiries").value(1))
                .andExpect(jsonPath("$.resolvedEnquiries").value(1))
                .andExpect(jsonPath("$.unreadEnquiries").value(3));

        mockMvc.perform(put("/api/enquiries/" + newEnquiryId + "/read")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadEnquiries").value(2));

        mockMvc.perform(put("/api/enquiries/" + inProgressEnquiryId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                        .contentType(APPLICATION_JSON)
                        .content("{\"status\":\"NEW\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.readAt").value(nullValue()));
        mockMvc.perform(get("/api/admin/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadEnquiries").value(2));
    }

    @Test
    void publicEnquirySubmissionPreservesAllLegacyResponseFields() throws Exception {
        MvcResult result = mockMvc.perform(post("/api/enquiries")
                        .contentType(APPLICATION_JSON)
                        .content("{\"name\":\"Public compatibility\","
                                + "\"email\":\"public@example.test\","
                                + "\"phone\":\"+1 555 123 4567\","
                                + "\"subject\":\"Compatibility subject\","
                                + "\"message\":\"Response contract verification\"}"))
                .andExpect(status().isCreated())
                .andReturn();

        String responseBody = result.getResponse().getContentAsString();
        Matcher fieldMatcher = Pattern.compile("\"[A-Za-z][A-Za-z0-9]*\":")
                .matcher(responseBody);
        int fieldCount = 0;
        while (fieldMatcher.find()) {
            fieldCount++;
        }
        org.junit.jupiter.api.Assertions.assertEquals(9, fieldCount);

        Long enquiryId = Long.valueOf(responseBody.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));
        Enquiry savedEnquiry = enquiryRepository.findById(enquiryId).orElseThrow();
        jsonPath("$.id").isNumber().match(result);
        jsonPath("$.name").value("Public compatibility").match(result);
        jsonPath("$.email").value("public@example.test").match(result);
        jsonPath("$.phone").value("+1 555 123 4567").match(result);
        jsonPath("$.subject").value("Compatibility subject").match(result);
        jsonPath("$.message").value("Response contract verification").match(result);
        jsonPath("$.status").value("NEW").match(result);
        jsonPath("$.createdAt").isString().match(result);
        jsonPath("$.updatedAt").isString().match(result);
        jsonPath("$.readAt").doesNotExist().match(result);
        org.junit.jupiter.api.Assertions.assertEquals(
                savedEnquiry.getCreatedAt(),
                LocalDateTime.parse(jsonStringField(responseBody, "createdAt")));
        org.junit.jupiter.api.Assertions.assertEquals(
                savedEnquiry.getUpdatedAt(),
                LocalDateTime.parse(jsonStringField(responseBody, "updatedAt")));
    }

    private String jsonStringField(String json, String fieldName) {
        Matcher matcher = Pattern.compile(
                        "\"" + Pattern.quote(fieldName) + "\"\\s*:\\s*\"([^\"]*)\"")
                .matcher(json);
        if (!matcher.find()) {
            throw new AssertionError("Missing JSON string field: " + fieldName);
        }
        return matcher.group(1);
    }

    private Long submitEnquiry(String name) throws Exception {
        String enquiry = "{\"name\":\"" + name + "\","
                + "\"email\":\"test@example.test\","
                + "\"phone\":\"+1 555 123 4567\","
                + "\"subject\":\"Test\",\"message\":\"Integration test\"}";
        MvcResult result = mockMvc.perform(post("/api/enquiries")
                        .contentType(APPLICATION_JSON)
                        .content(enquiry))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.status").value("NEW"))
                .andExpect(jsonPath("$.readAt").doesNotExist())
                .andReturn();
        String responseBody = result.getResponse().getContentAsString();
        return Long.valueOf(responseBody.replaceAll("(?s).*\"id\":(\\d+).*", "$1"));
    }

    private ResultActions putContact(Map<String, Object> request) throws Exception {
        return mockMvc.perform(put(CONTACT_ADMIN_PATH)
                .header(HttpHeaders.AUTHORIZATION, bearerToken("ADMIN"))
                .contentType(APPLICATION_JSON)
                .content(toJson(request)));
    }

    private ContactPageContent contactContent() {
        return contactRepository.findByPageKey("CONTACT").orElseThrow();
    }

    private ContactPageContent readContactInFreshTransaction() {
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);
        transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        return transaction.execute(status -> {
            entityManager.clear();
            return contactRepository.findByPageKey("CONTACT").orElseThrow();
        });
    }

    private Map<String, Object> contactRequest(ContactPageContent content) {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("heroTag", content.getHeroTag());
        request.put("heroHeading", content.getHeroHeading());
        request.put("heroHeadingAccent", content.getHeroHeadingAccent());
        request.put("heroDescription", content.getHeroDescription());
        request.put("phoneNumber", content.getPhoneNumber());
        request.put("email", content.getEmail());
        request.put("address", content.getAddress());
        request.put("workingHours", content.getWorkingHours());
        request.put("contactInfoVisible", content.getContactInfoVisible());
        request.put("whatsappNumber", content.getWhatsappNumber());
        request.put("whatsappButtonText", content.getWhatsappButtonText());
        request.put("whatsappDefaultMessage", content.getWhatsappDefaultMessage());
        request.put("whatsappEnabled", content.getWhatsappEnabled());
        request.put("supportingHeading", content.getSupportingHeading());
        request.put("supportingDescription", content.getSupportingDescription());
        request.put("bottomCtaHeading", content.getBottomCtaHeading());
        request.put("bottomCtaDescription", content.getBottomCtaDescription());
        request.put("bottomCtaButtonText", content.getBottomCtaButtonText());
        request.put("bottomCtaVisible", content.getBottomCtaVisible());
        request.put("published", content.getPublished());
        return request;
    }

    private Service service(String title, String slug, boolean active, int order) {
        Service service = new Service();
        service.setTitle(title);
        service.setSlug(slug);
        service.setShortDescription(title + " description");
        service.setDescription(title + " details");
        service.setActive(active);
        service.setDisplayOrder(order);
        return service;
    }

    private Portfolio portfolio(String title, String slug, boolean active, boolean featured, int order) {
        Portfolio portfolio = new Portfolio();
        portfolio.setTitle(title);
        portfolio.setSlug(slug);
        portfolio.setCategory("Integration test");
        portfolio.setDescription(title + " description");
        portfolio.setActive(active);
        portfolio.setFeatured(featured);
        portfolio.setDisplayOrder(order);
        return portfolio;
    }

    private String bearerToken(String role) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("prarthana-digital-marketing")
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .subject("test-" + role.toLowerCase())
                .claim("authorities", List.of("ROLE_" + role))
                .build();
        return "Bearer " + jwtEncoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private Map<String, Object> validContactRequest() {
        Map<String, Object> request = new LinkedHashMap<>();
        request.put("heroTag", "GET IN TOUCH");
        request.put("heroHeading", "Let's Start a Conversation.");
        request.put("heroHeadingAccent", "Grow Your Business Online.");
        request.put("heroDescription", "Contact us about your goals.");
        request.put("phoneNumber", null);
        request.put("email", null);
        request.put("address", null);
        request.put("workingHours", null);
        request.put("contactInfoVisible", true);
        request.put("whatsappNumber", "919527218040");
        request.put("whatsappButtonText", "Start a WhatsApp Chat");
        request.put("whatsappDefaultMessage", "Hello, I would like to know more.");
        request.put("whatsappEnabled", true);
        request.put("supportingHeading", "Let's Connect");
        request.put("supportingDescription", "Tell us what you want to achieve.");
        request.put("bottomCtaHeading", "Your Next Big Idea Starts Here.");
        request.put("bottomCtaDescription", "Let's build your digital presence.");
        request.put("bottomCtaButtonText", "Explore Our Services");
        request.put("bottomCtaVisible", true);
        request.put("published", true);
        return request;
    }

    private String toJson(Map<String, Object> values) {
        StringBuilder json = new StringBuilder("{");
        boolean first = true;
        for (Map.Entry<String, Object> entry : values.entrySet()) {
            if (!first) {
                json.append(',');
            }
            first = false;
            json.append('"').append(escapeJson(entry.getKey())).append("\":");
            Object value = entry.getValue();
            if (value == null) {
                json.append("null");
            } else if (value instanceof Boolean || value instanceof Number) {
                json.append(value);
            } else {
                json.append('"').append(escapeJson(value.toString())).append('"');
            }
        }
        return json.append('}').toString();
    }

    private String escapeJson(String value) {
        return value.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r");
    }
}
