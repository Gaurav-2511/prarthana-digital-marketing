package com.prarthana.digitalmarketing.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Properties;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

class SecurityConfigCorsTest {

    @Test
    void acceptsAnExplicitlyConfiguredOrigin() {
        CorsConfiguration configuration = corsConfiguration(
                "https://site.example, https://admin.example"
        );

        assertEquals(
                List.of("https://site.example", "https://admin.example"),
                configuration.getAllowedOrigins()
        );
        assertEquals(
                "https://site.example",
                configuration.checkOrigin("https://site.example")
        );
    }

    @Test
    void rejectsAnUnlistedRequestOrigin() {
        CorsConfiguration configuration = corsConfiguration("https://site.example");

        assertNull(configuration.checkOrigin("https://unlisted.example"));
    }

    @Test
    void allowsLocalDevelopmentOrigin() throws IOException {
        Properties properties = new Properties();
        try (InputStream input = getClass().getClassLoader()
                .getResourceAsStream("application-dev.properties")) {
            assertNotNull(input, "Development profile properties must be available");
            properties.load(input);
        }

        CorsConfiguration configuration = corsConfiguration(
                properties.getProperty("app.cors.allowed-origins")
        );

        assertEquals(
                "http://localhost:4200",
                configuration.checkOrigin("http://localhost:4200")
        );
    }

    @Test
    void rejectsMissingBlankWildcardAndInvalidOrigins() {
        SecurityConfig securityConfig = new SecurityConfig();

        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource(null)
        );
        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource("")
        );
        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource(" , ")
        );
        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource("*")
        );
        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource("https://site.example, *")
        );
        assertThrows(
                IllegalStateException.class,
                () -> securityConfig.corsConfigurationSource("https://site.example/path")
        );
    }

    private CorsConfiguration corsConfiguration(String configuredOrigins) {
        var source = new SecurityConfig().corsConfigurationSource(configuredOrigins);
        return source.getCorsConfiguration(
                new MockHttpServletRequest("GET", "/api/services")
        );
    }
}
