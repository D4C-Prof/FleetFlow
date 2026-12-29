package lockin.fleeflow.apigateway;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.reactive.EnableWebFluxSecurity;
import org.springframework.security.config.web.server.ServerHttpSecurity;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.ReactiveJwtAuthenticationConverter;
import org.springframework.security.web.server.SecurityWebFilterChain;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@Configuration
@EnableWebFluxSecurity
public class SecurityConfig {

    @Bean
    SecurityWebFilterChain securityWebFilterChain(ServerHttpSecurity http) {
        return http
                .csrf(ServerHttpSecurity.CsrfSpec::disable)
                .authorizeExchange(exchange -> exchange
                        .pathMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .pathMatchers("/eureka/**").permitAll()
                        .pathMatchers("/api/notifications/**").permitAll()
                        // Lecture : user ou admin
                        .pathMatchers(HttpMethod.GET, "/**").hasAnyRole("user", "admin")
                        // Ajout, modification, suppression : admin seulement
                        .anyExchange().hasRole("admin"))
                .oauth2ResourceServer(oauth2 -> oauth2.jwt(jwt ->
                        jwt.jwtAuthenticationConverter(jwtConverter())))
                .build();
    }

    // Lit les rôles du client apiGateway dans le token : admin devient ROLE_admin
    private ReactiveJwtAuthenticationConverter jwtConverter() {
        ReactiveJwtAuthenticationConverter converter = new ReactiveJwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            Map<String, Object> resourceAccess = jwt.getClaim("resource_access");
            if (resourceAccess == null
                    || !(resourceAccess.get("apiGateway") instanceof Map<?, ?> client)
                    || !(client.get("roles") instanceof List<?> roles)) {
                return Flux.empty();
            }
            return Flux.fromIterable(roles)
                    .<GrantedAuthority>map(role -> new SimpleGrantedAuthority("ROLE_" + role));
        });
        return converter;
    }
}
