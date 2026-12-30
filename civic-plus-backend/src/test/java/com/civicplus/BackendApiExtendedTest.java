package com.civicplus;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.civicplus.entity.AnimalReport;
import com.civicplus.entity.ContactMessage;
import com.civicplus.entity.LocationReport;
import com.civicplus.enums.AnimalCategory;
import com.civicplus.enums.LocationIssueCategory;
import com.civicplus.enums.ReportStatus;
import com.civicplus.repository.AnimalReportRepository;
import com.civicplus.repository.ContactMessageRepository;
import com.civicplus.repository.LocationReportRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class BackendApiExtendedTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AnimalReportRepository animalReportRepository;

    @Autowired
    private LocationReportRepository locationReportRepository;

    @Autowired
    private ContactMessageRepository contactMessageRepository;

    @Test
    void recentReportsShouldBeNewestFirstAndHidePii() throws Exception {
        AnimalReport a1 = saveAnimal("CP-ANM-REC00001", "Alice Hidden", AnimalCategory.STRAY_ANIMAL, ReportStatus.PENDING);
        Thread.sleep(25);
        LocationReport l1 = saveLocation("CP-LOC-REC00001", "Bob Hidden", LocationIssueCategory.POTHOLES, "Pothole A", ReportStatus.IN_PROGRESS);
        Thread.sleep(25);
        AnimalReport a2 = saveAnimal("CP-ANM-REC00002", "Carol Hidden", AnimalCategory.INJURED_ANIMAL, ReportStatus.RESOLVED);
        Thread.sleep(25);
        LocationReport l2 = saveLocation("CP-LOC-REC00002", "Dave Hidden", LocationIssueCategory.WATER_LEAKAGE, "Leak B", ReportStatus.PENDING);

        MvcResult result = mockMvc.perform(get("/api/reports/recent?limit=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data", hasSize(3)))
                // Newest first: l2, a2, l1 (a1 excluded by limit=3)
                .andExpect(jsonPath("$.data[0].reportId", is(l2.getReportId())))
                .andExpect(jsonPath("$.data[1].reportId", is(a2.getReportId())))
                .andExpect(jsonPath("$.data[2].reportId", is(l1.getReportId())))
                // No PII fields anywhere in response
                .andExpect(jsonPath("$.data[0].mobileNumber").doesNotExist())
                .andExpect(jsonPath("$.data[0].email").doesNotExist())
                .andExpect(jsonPath("$.data[0].citizenName").doesNotExist())
                .andExpect(jsonPath("$.data[0].address").doesNotExist())
                .andReturn();

        assert a1 != null && result.getResponse().getContentAsString().contains(l2.getReportId());
    }

    @Test
    void adminFilteringPaginationAndContactMessagesWork() throws Exception {
        saveAnimal("CP-ANM-FLT00001", "Sita Verma", AnimalCategory.STRAY_ANIMAL, ReportStatus.PENDING);
        saveAnimal("CP-ANM-FLT00002", "Mohan Rao", AnimalCategory.ABANDONED_ANIMAL, ReportStatus.RESOLVED);
        saveLocation("CP-LOC-FLT00001", "Sita Verma", LocationIssueCategory.WATER_LEAKAGE, "Main Pipe Leak", ReportStatus.PENDING);
        saveLocation("CP-LOC-FLT00002", "Karan Patel", LocationIssueCategory.GARBAGE_DUMPING, "Corner Dump", ReportStatus.IN_PROGRESS);

        ContactMessage msg = new ContactMessage();
        msg.setName("Ananya Roy");
        msg.setEmail("ananya@example.com");
        msg.setSubject("Park cleanup inquiry");
        msg.setMessage("Would like to coordinate a Sunday cleanup drive.");
        contactMessageRepository.save(msg);

        MockHttpSession session = loginAsAdminWithCsrfHelper();
        String today = LocalDate.now().toString();
        String futureDate = LocalDate.now().plusDays(5).toString();

        // Search across both tables by citizen name
        mockMvc.perform(get("/api/admin/reports")
                        .session(session)
                        .param("search", "Sita Verma")
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.totalItems", is(2)))
                .andExpect(jsonPath("$.data.totalPages", is(2)));

        // Filter animal reports by category + status
        mockMvc.perform(get("/api/admin/reports/animal")
                        .session(session)
                        .param("category", "STRAY_ANIMAL")
                        .param("status", "PENDING"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].reportId", is("CP-ANM-FLT00001")));

        // Filter location reports by category + date range (in range)
        mockMvc.perform(get("/api/admin/reports/location")
                        .session(session)
                        .param("category", "WATER_LEAKAGE")
                        .param("fromDate", today)
                        .param("toDate", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(1)))
                .andExpect(jsonPath("$.data.items[0].reportId", is("CP-LOC-FLT00001")));

        // Filter with future fromDate returns empty list
        mockMvc.perform(get("/api/admin/reports/location")
                        .session(session)
                        .param("fromDate", futureDate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(0)))
                .andExpect(jsonPath("$.data.totalItems", is(0)));

        // Contact messages endpoint returns saved message newest-first (initially unread)
        MvcResult msgListRes = mockMvc.perform(get("/api/admin/contact-messages")
                        .session(session)
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].subject", is("Park cleanup inquiry")))
                .andExpect(jsonPath("$.data.items[0].name", is("Ananya Roy")))
                .andExpect(jsonPath("$.data.items[0].isRead", is(false)))
                .andReturn();

        long msgId = objectMapper.readTree(msgListRes.getResponse().getContentAsString())
                .path("data").path("items").get(0).path("id").asLong();

        // Unread count endpoint & dashboard unreadContactMessages reflect 1 unread message
        mockMvc.perform(get("/api/admin/contact-messages/unread-count").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount", is(1)));

        mockMvc.perform(get("/api/admin/dashboard/stats").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadContactMessages", is(1)));

        // PATCH mark as read succeeds with CSRF and persists isRead=true
        mockMvc.perform(patch("/api/admin/contact-messages/{id}/read", msgId)
                        .session(session)
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isRead", is(true)));

        // Unread count drops to 0 and non-existent message returns 404
        mockMvc.perform(get("/api/admin/contact-messages/unread-count").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.unreadCount", is(0)));

        mockMvc.perform(patch("/api/admin/contact-messages/999999/read")
                        .session(session)
                        .with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void csrfProtectionBlocksMissingTokenOnAdminMutationsAndAcceptsIssuedToken() throws Exception {
        LocationReport report = saveLocation(
                "CP-LOC-CSRF0001", "Test Citizen", LocationIssueCategory.POTHOLES, "CSRF Road Issue", ReportStatus.PENDING);

        // 1. Fetch real CSRF token & cookie from /api/csrf
        MvcResult csrfRes = mockMvc.perform(get("/api/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.token", notNullValue()))
                .andExpect(jsonPath("$.data.headerName", is("X-XSRF-TOKEN")))
                .andReturn();

        JsonNode csrfJson = objectMapper.readTree(csrfRes.getResponse().getContentAsString());
        String token = csrfJson.path("data").path("token").asText();
        String headerName = csrfJson.path("data").path("headerName").asText();
        Cookie xsrfCookie = csrfRes.getResponse().getCookie("XSRF-TOKEN");

        // 2. POST /api/admin/login works WITHOUT CSRF cookie (mobile browsers blocking 3rd-party cookies)
        MvcResult mobileLoginRes = mockMvc.perform(post("/api/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"testadmin@civicplus.local\",\"password\":\"TestAdmin#2026!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email", is("testadmin@civicplus.local")))
                .andExpect(jsonPath("$.data.token", notNullValue()))
                .andReturn();

        String bearerToken = objectMapper.readTree(mobileLoginRes.getResponse().getContentAsString())
                .path("data").path("token").asText();

        // 2b. Invalid Bearer token is rejected with 401
        mockMvc.perform(get("/api/admin/me")
                        .header("Authorization", "Bearer invalid.tampered.token"))
                .andExpect(status().isUnauthorized());

        // 2c. Valid Bearer token works with NO cookies on GET and PATCH
        mockMvc.perform(get("/api/admin/me")
                        .header("Authorization", "Bearer " + bearerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email", is("testadmin@civicplus.local")));

        mockMvc.perform(patch("/api/admin/reports/{id}/status", report.getReportId())
                        .header("Authorization", "Bearer " + bearerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\",\"remarks\":\"Mobile bearer verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN_PROGRESS")));

        // 3. POST /api/admin/login WITH real XSRF-TOKEN cookie + header also succeeds (200)
        MvcResult loginRes = mockMvc.perform(post("/api/admin/login")
                        .cookie(xsrfCookie)
                        .header(headerName, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"testadmin@civicplus.local\",\"password\":\"TestAdmin#2026!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email", is("testadmin@civicplus.local")))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginRes.getRequest().getSession(false);

        // 4. Cookie-session PATCH /api/admin/reports/{id}/status WITHOUT CSRF token STILL returns 403
        mockMvc.perform(patch("/api/admin/reports/{id}/status", report.getReportId())
                        .session(session)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"remarks\":\"Should be blocked\"}"))
                .andExpect(status().isForbidden());

        // 5. Cookie-session PATCH WITH valid CSRF cookie + header succeeds (200)
        mockMvc.perform(patch("/api/admin/reports/{id}/status", report.getReportId())
                        .session(session)
                        .cookie(xsrfCookie)
                        .header(headerName, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"remarks\":\"CSRF verified\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("RESOLVED")));
    }

    private MockHttpSession loginAsAdminWithCsrfHelper() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/admin/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"testadmin@civicplus.local\",\"password\":\"TestAdmin#2026!\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return (MockHttpSession) login.getRequest().getSession(false);
    }

    private AnimalReport saveAnimal(String reportId, String citizenName, AnimalCategory category, ReportStatus status) {
        AnimalReport r = new AnimalReport();
        r.setReportId(reportId);
        r.setCitizenName(citizenName);
        r.setMobileNumber("9876543210");
        r.setEmail(citizenName.toLowerCase().replace(" ", ".") + "@example.com");
        r.setAnimalCategory(category);
        r.setAnimalType("Dog");
        r.setDescription("Sample animal description for automated testing.");
        r.setImagePath("test-animal.jpg");
        r.setAddress("123 Park Street");
        r.setStatus(status);
        return animalReportRepository.saveAndFlush(r);
    }

    private LocationReport saveLocation(String reportId, String citizenName, LocationIssueCategory category, String title, ReportStatus status) {
        LocationReport r = new LocationReport();
        r.setReportId(reportId);
        r.setCitizenName(citizenName);
        r.setMobileNumber("9123456789");
        r.setEmail(citizenName.toLowerCase().replace(" ", ".") + "@example.com");
        r.setIssueCategory(category);
        r.setIssueTitle(title);
        r.setDescription("Sample location issue description for automated testing.");
        r.setImagePath("test-location.jpg");
        r.setAddress("456 Civic Avenue");
        r.setLocality("Central Ward");
        r.setStatus(status);
        return locationReportRepository.saveAndFlush(r);
    }
}
