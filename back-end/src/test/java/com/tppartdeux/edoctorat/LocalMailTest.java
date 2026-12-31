package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.service.auth.SendGridEmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class LocalMailTest {
    @Test
    void verificationStaysLocalOnlyInDevelopment(@TempDir Path folder) throws Exception {
        var env = new MockEnvironment();
        env.setActiveProfiles("dev");
        var mail = new SendGridEmailService(env);
        ReflectionTestUtils.setField(mail, "localOutbox", folder.toString());
        ReflectionTestUtils.setField(mail, "sendGridApiKey", "");
        ReflectionTestUtils.setField(mail, "frontendUrl", "http://localhost:3000");
        mail.sendEmailVerification("test@example.invalid", "<b>Test</b>", "test-link");
        try (var files = Files.list(folder)) {
            var html = Files.readString(files.findFirst().orElseThrow());
            assertTrue(html.contains("http://localhost:3000/verify-email?token=test-link"));
            assertFalse(html.contains("<b>Test</b>"));
        }
        env.setActiveProfiles("dev", "prod");
        assertFalse(mail.isLocalDelivery());
        env.setActiveProfiles("production");
        assertFalse(mail.isLocalDelivery());
        env.setActiveProfiles("dev");
        ReflectionTestUtils.setField(mail, "sendGridApiKey", "configured");
        assertFalse(mail.isLocalDelivery());
    }
}