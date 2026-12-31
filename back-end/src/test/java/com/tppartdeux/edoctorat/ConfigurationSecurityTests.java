package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.configuration.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.context.support.GenericApplicationContext;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class ConfigurationSecurityTests {
    private String origins(String... profiles) {
        try (var context = new GenericApplicationContext()) {
            var env = context.getEnvironment();
            env.getPropertySources().remove("systemEnvironment");
            env.getPropertySources().remove("systemProperties");
            // The test classpath shadows the deployed properties with H2 settings.
            env.getPropertySources().addFirst(new org.springframework.core.env.MapPropertySource(
                    "mainConfig", java.util.Map.of("spring.config.location", "file:./src/main/resources/application.properties")));
            env.setActiveProfiles(profiles);
            new ConfigDataApplicationContextInitializer().initialize(context);
            assertEquals("none", env.getProperty("spring.jpa.hibernate.ddl-auto"));
            assertEquals("INFO", env.getProperty("logging.level.org.springframework.security"));
            if (profiles.length == 0) {
                assertTrue(env.matchesProfiles("dev"));
                assertTrue(env.getRequiredProperty("spring.config.import").startsWith("optional:file:"));
            } else if (!java.util.Arrays.asList(profiles).contains("dev") || profiles.length > 1) {
                assertNull(env.getProperty("spring.config.import"));
            }
            return env.getProperty("app.cors.allowed-origins");
        }
    }

    @Test
    void productionDoesNotImportLocalSettings() {
        assertEquals(origins("dev"), origins());
        assertEquals("", origins("prod"));
        assertEquals("", origins("dev", "prod"));
    }

    @Test
    void onlyExplicitOriginsReceiveCredentials() {
        var security = new SecurityConfig(null);
        ReflectionTestUtils.setField(security, "allowedOrigins", origins("dev"));
        var request = new MockHttpServletRequest("OPTIONS", "/api/login");
        var cors = security.corsConfigurationSource().getCorsConfiguration(request);
        assertNotNull(cors);
        assertTrue(cors.getAllowCredentials());
        assertEquals("http://localhost:3000", cors.checkOrigin("http://localhost:3000"));
        assertNull(cors.checkOrigin("http://localhost:5173"));
        assertNull(cors.checkOrigin("https://untrusted.example"));
        ReflectionTestUtils.setField(security, "allowedOrigins", "https://app.example,*");
        assertThrows(IllegalArgumentException.class, security::corsConfigurationSource);
    }
}
