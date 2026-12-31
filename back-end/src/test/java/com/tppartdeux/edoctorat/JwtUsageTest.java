package com.tppartdeux.edoctorat;

import com.tppartdeux.edoctorat.security.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import static org.junit.jupiter.api.Assertions.*;

class JwtUsageTest {
    @Test
    void interditLaConfusionDesTypesDeJetons() {
        var service = new JwtTokenService();
        ReflectionTestUtils.setField(service, "secrekey", java.util.UUID.randomUUID().toString());
        ReflectionTestUtils.setField(service, "accessTokenExperationTime", 60000L);
        ReflectionTestUtils.setField(service, "refreshTokenExpirationTime", 60000L);
        service.init();
        String access = service.generateAccessToken("essai", java.util.List.of("professeur"));
        String refresh = service.generateRefreshToken("essai");
        assertTrue(service.validateToken(access));
        assertTrue(service.validateRefreshToken(refresh));
        assertFalse(service.validateToken(refresh));
        assertFalse(service.validateRefreshToken(access));
        assertFalse(service.validateToken(service.generatePasswordResetToken("essai")));
        assertFalse(service.validateToken(service.generateEmailVerificationToken("essai")));
        assertFalse(service.validateToken("invalide"));
    }
}
