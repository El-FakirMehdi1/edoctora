package com.tppartdeux.edoctorat;

import com.sendgrid.Method;
import com.sendgrid.Request;
import com.sendgrid.Response;
import com.sendgrid.SendGrid;
import com.tppartdeux.edoctorat.service.auth.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.profiles.active=test", "spring.config.location=classpath:/application.properties",
        "spring.datasource.url=jdbc:h2:mem:authmail;MODE=MySQL;NON_KEYWORDS=USER,GROUP,YEAR,VALUE,KEY",
        "sendgrid.api.key=unused", "sender.name=E-Doctorat"
})
class AuthenticationEmailTests {
    @Autowired UserService users;
    @Autowired PasswordEncoder encoder;
    @org.springframework.test.context.bean.override.mockito.MockitoBean(name = "applicationTaskExecutor")
    org.springframework.core.task.AsyncTaskExecutor executor;
    private MockMvc mvc;
    private final List<Request> messages = new ArrayList<>();
    private final String email = UUID.randomUUID() + "@example.invalid";

    @BeforeEach
    void setup(@Autowired WebApplicationContext context, @Autowired FilterChainProxy security) {
        // Run queued mail in this thread so the mock transport captures it.
        doAnswer(call -> {
            call.getArgument(0, Runnable.class).run();
            return null;
        }).when(executor).execute(any(Runnable.class));
        mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
    }

    private org.mockito.MockedConstruction<SendGrid> transport(int statusCode) {
        return mockConstruction(SendGrid.class, (client, context) -> {
            when(client.api(any(Request.class))).thenAnswer(call -> {
                messages.add(call.getArgument(0));
                var response = new Response();
                response.setStatusCode(statusCode);
                return response;
            });
        });
    }

    private org.springframework.test.web.servlet.ResultActions register() throws Exception {
        return mvc.perform(post("/api/register/candidat/").contentType("application/json").content("""
                {"email":"%s","nom":"Test","prenom":"Recette","password":"%s"}
                """.formatted(email, UUID.randomUUID())));
    }

    // No test transaction: inspect the database after the service transaction ends.
    @Test
    void rejectedMailRollsBackRegistration() throws Exception {
        try (var ignored = transport(401)) {
            register().andExpect(status().isServiceUnavailable());
            assertEquals(1, messages.size());
            assertFalse(users.existsByEmail(email));
        }
    }

    private String token(int index, String route) {
        var request = messages.get(index);
        assertEquals(Method.POST, request.getMethod());
        assertEquals("mail/send", request.getEndpoint());
        String body = request.getBody();
        assertTrue(body.contains(email) && body.contains("unused@example.invalid") && body.contains("E-Doctorat"));
        var link = Pattern.compile(Pattern.quote("http://localhost:3000/" + route + "?token=")
                + "([A-Za-z0-9_.-]+)").matcher(body);
        assertTrue(link.find());
        return link.group(1);
    }

    @Test
    void resendOnlyForPendingCandidatesAndLimitRepeatedRequests() throws Exception {
        try (var ignored = transport(202)) {
            register().andExpect(status().isOk());
            var accepted = resend(" " + email.toUpperCase(java.util.Locale.ROOT) + " ")
                    .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
            assertEquals(2, messages.size());
            assertFalse(users.verifie(email));
            resend(email).andExpect(status().isTooManyRequests());
            var unknown = resend("unknown@example.invalid").andExpect(status().isAccepted());
            assertEquals(accepted, unknown.andReturn().getResponse().getContentAsString());
            assertEquals(2, messages.size());
            mvc.perform(post("/api/verify-email/").contentType("application/json")
                    .content("{\"token\":\"" + token(1, "verify-email") + "\"}")).andExpect(status().isOk());
            assertTrue(users.verifie(email));
            assertEquals(3, messages.size());
            mvc.perform(get("/api/check-verification-status/" + email))
                    .andExpect(status().is4xxClientError());
        }
    }

    private org.springframework.test.web.servlet.ResultActions resend(String address) throws Exception {
        return mvc.perform(post("/api/resend-verification/").contentType("application/json")
                .content("{\"email\":\"" + address + "\"}"));
    }

    @Test
    void registrationActivationWelcomeAndReset() throws Exception {
        try (var ignored = transport(202)) {
            register().andExpect(status().isOk());
            assertFalse(users.verifie(email));
            mvc.perform(post("/api/verify-email/").contentType("application/json")
                    .content("{\"token\":\"" + token(0, "verify-email") + "\"}")).andExpect(status().isOk());
            assertTrue(users.verifie(email));
            resend(email).andExpect(status().isAccepted());
            assertEquals(2, messages.size());
            assertTrue(messages.get(1).getBody().contains("http://localhost:3000/login"));

            mvc.perform(post("/api/request-password-reset/").contentType("application/json")
                    .content("{\"email\":\"" + email + "\",\"redirectUrl\":\"https://example.invalid/\"}"))
                    .andExpect(status().isOk());
            String password = UUID.randomUUID().toString();
            mvc.perform(patch("/api/perform-password-reset/").contentType("application/json")
                    .content("{\"password\":\"" + password + "\",\"token\":\"" + token(2, "reset-password") + "\"}"))
                    .andExpect(status().isOk());
            assertTrue(encoder.matches(password, users.findByEmail(email).orElseThrow().getPassword()));
            assertEquals(3, messages.size());
            for (var message : messages) {
                String json = message.getBody();
                assertTrue(json.contains("\"click_tracking\""));
                assertTrue(json.contains("\"enable\":false"));
                assertTrue(json.contains("\"enable_text\":false"));
            }
        }
    }
}
