
package com.prarthana.digitalmarketing.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                .cors(Customizer.withDefaults())
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )

                .authorizeHttpRequests(auth -> auth

                        // Public endpoints
                        .requestMatchers(
                                "/api/health",
                                "/api/auth/login",
                                "/api/content/about"
                        ).permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/content/contact").permitAll()

                        .requestMatchers("/api/admin/content/contact/**").hasRole("ADMIN")

                        // Admin-only About page content management
                        .requestMatchers("/api/admin/content/**").hasRole("ADMIN")

                        // Public: Submit enquiry
                        .requestMatchers(HttpMethod.POST, "/api/enquiries").permitAll()

                        // Public: Only active services and portfolios
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/services/active",
                                "/api/portfolios/active",
                                "/api/portfolios/featured"
                        ).permitAll()

                        // Admin: Enquiry management
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/enquiries",
                                "/api/enquiries/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/enquiries/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/enquiries/**"
                        ).hasRole("ADMIN")

                        // Admin: Dashboard
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // Admin: All other service and portfolio GET endpoints
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/services",
                                "/api/services/**",
                                "/api/portfolios",
                                "/api/portfolios/**"
                        ).hasRole("ADMIN")

                        // Admin: Service and portfolio management
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/services/**",
                                "/api/portfolios/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/services/**",
                                "/api/portfolios/**"
                        ).hasRole("ADMIN")

                        .requestMatchers(
                                HttpMethod.DELETE,
                                "/api/services/**",
                                "/api/portfolios/**"
                        ).hasRole("ADMIN")

                        .anyRequest().authenticated()
                )

                .oauth2ResourceServer(oauth2 -> oauth2
                        .jwt(jwt -> jwt
                                .jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                );

        return http.build();
    }

    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter authoritiesConverter =
                new JwtGrantedAuthoritiesConverter();

        authoritiesConverter.setAuthoritiesClaimName("authorities");
        authoritiesConverter.setAuthorityPrefix("");

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);

        return converter;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration) throws Exception {

        return configuration.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origins:}")
            String configuredOrigins) {

        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = configuredOrigins == null
                ? List.of()
                : Arrays.stream(configuredOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
        if (allowedOrigins.isEmpty()
                || allowedOrigins.stream().anyMatch(origin ->
                origin.equals("*") || !isValidOrigin(origin))) {
            throw new IllegalStateException(
                    "CORS must be configured with explicit allowed origins."
            );
        }

        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );
        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type", "Accept")
        );
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    private boolean isValidOrigin(String origin) {
        try {
            URI uri = URI.create(origin);
            return ("http".equalsIgnoreCase(uri.getScheme())
                    || "https".equalsIgnoreCase(uri.getScheme()))
                    && uri.getHost() != null
                    && uri.getUserInfo() == null
                    && (uri.getRawPath() == null || uri.getRawPath().isEmpty())
                    && uri.getRawQuery() == null
                    && uri.getRawFragment() == null
                    && (uri.getPort() == -1 || uri.getPort() <= 65535);
        } catch (IllegalArgumentException exception) {
            return false;
        }
    }
}
