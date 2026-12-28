package com.civicplus;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CivicPlusIntegrationTest {

    // Minimal valid 1x1 PNG bytes (magic header matches PNG signature)
    private static final byte[] VALID_PNG_BYTES = new byte[] {
        (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte) 0xC4,
        (byte) 0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
        0x54, 0x78, (byte) 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, (byte) 0xB4, 0x00,
        0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, (byte) 0xAE,
        0x42, 0x60, (byte) 0x82
    };

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void healthEndpointShouldReturnUp() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.status", is("UP")));
    }

    @Test
    void unauthorizedAdminEndpointsShouldReturn401() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard/stats"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success", is(false)));

        mockMvc.perform(get("/api/admin/reports"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void animalReportSubmissionShouldRejectFakeImage() throws Exception {
        MockMultipartFile fakeImage = new MockMultipartFile(
                "image", "malware.png", "image/png", "not a real png image".getBytes());

        mockMvc.perform(multipart("/api/reports/animal")
                        .file(fakeImage)
                        .param("citizenName", "Test User")
                        .param("mobileNumber", "9876543210")
                        .param("animalCategory", "INJURED_ANIMAL")
                        .param("description", "Injured dog near the community bus stop.")
                        .param("address", "Sector 12, Main Road"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success", is(false)));
    }

    @Test
    void endToEndReportLifecycleAndAdminStatusUpdate() throws Exception {
        // 1. Submit animal report
        MockMultipartFile png = new MockMultipartFile(
                "image", "photo.png", "image/png", VALID_PNG_BYTES);

        MvcResult submitAnimal = mockMvc.perform(multipart("/api/reports/animal")
                        .file(png)
                        .param("citizenName", "Priya Sharma")
                        .param("mobileNumber", "9876543211")
                        .param("email", "priya@example.com")
                        .param("animalCategory", "INJURED_ANIMAL")
                        .param("animalType", "Street Dog")
                        .param("description", "Dog limping near central park gate and needs vet care.")
                        .param("address", "Central Park Gate 1, Sector 5")
                        .param("latitude", "28.6139")
                        .param("longitude", "77.2090"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data.reportId", startsWith("CP-ANM-")))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andReturn();

        String animalId = objectMapper.readTree(submitAnimal.getResponse().getContentAsString())
                .path("data").path("reportId").asText();

        // 2. Submit location report
        MvcResult submitLocation = mockMvc.perform(multipart("/api/reports/location")
                        .file(png)
                        .param("citizenName", "Amit Verma")
                        .param("mobileNumber", "9811122233")
                        .param("issueCategory", "POTHOLES")
                        .param("issueTitle", "Large pothole near station")
                        .param("description", "Deep pothole covering half the road lane near the entrance.")
                        .param("address", "Station Road, East Side")
                        .param("locality", "Station Road"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.reportId", startsWith("CP-LOC-")))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andReturn();

        String locationId = objectMapper.readTree(submitLocation.getResponse().getContentAsString())
                .path("data").path("reportId").asText();

        // 3. Public tracking must NOT expose private citizen contact fields
        mockMvc.perform(get("/api/reports/track/{id}", animalId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reportId", is(animalId)))
                .andExpect(jsonPath("$.data.status", is("PENDING")))
                .andExpect(jsonPath("$.data.mobileNumber").doesNotExist())
                .andExpect(jsonPath("$.data.email").doesNotExist())
                .andExpect(jsonPath("$.data.citizenName").doesNotExist())
                .andExpect(jsonPath("$.data.statusHistory", notNullValue()));

        mockMvc.perform(get("/api/reports/track/CP-NON-EXISTENT"))
                .andExpect(status().isNotFound());

        // 4. Submit contact message
        mockMvc.perform(post("/api/contact")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ravi\",\"email\":\"ravi@example.com\",\"subject\":\"Feedback\",\"message\":\"Great civic reporting portal!\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success", is(true)));

        // 5. Login as seeded test admin (requires CSRF)
        MvcResult loginResult = mockMvc.perform(post("/api/admin/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"testadmin@civicplus.local\",\"password\":\"TestAdmin#2026!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email", is("testadmin@civicplus.local")))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);

        // 6. Admin can fetch image & dashboard stats
        mockMvc.perform(get("/api/admin/reports/{id}/image", animalId).session(session))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/dashboard/stats").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalReports").isNumber());

        // 7. Admin updates status PENDING -> IN_PROGRESS -> RESOLVED
        mockMvc.perform(patch("/api/admin/reports/{id}/status", locationId)
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"IN_PROGRESS\",\"remarks\":\"Maintenance team assigned.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN_PROGRESS")));

        // 8. Public tracking immediately reflects updated status & history
        MvcResult tracked = mockMvc.perform(get("/api/reports/track/{id}", locationId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("IN_PROGRESS")))
                .andReturn();

        JsonNode historyNode = objectMapper.readTree(tracked.getResponse().getContentAsString())
                .path("data").path("statusHistory");
        assert historyNode.size() == 2;

        // 9. Admin marks RESOLVED, then verify finalized status cannot revert
        mockMvc.perform(patch("/api/admin/reports/{id}/status", locationId)
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESOLVED\",\"remarks\":\"Road repaired.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status", is("RESOLVED")));

        mockMvc.perform(patch("/api/admin/reports/{id}/status", locationId)
                        .session(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PENDING\",\"remarks\":\"Reopen attempt\"}"))
                .andExpect(status().isBadRequest());

        // 10. Public statistics reflect real DB state
        mockMvc.perform(get("/api/reports/statistics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.resolvedReports", is(1)));

        // 11. Logout invalidates session
        mockMvc.perform(post("/api/admin/logout").session(session).with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success", is(true)))
                .andExpect(jsonPath("$.data").doesNotExist());

        mockMvc.perform(get("/api/admin/me").session(session))
                .andExpect(status().isUnauthorized());
    }
}
