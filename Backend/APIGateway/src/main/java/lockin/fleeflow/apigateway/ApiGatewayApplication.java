package lockin.fleeflow.apigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.List;

@SpringBootApplication
@EnableDiscoveryClient
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }

    @Bean
    public RouteLocator gatewayRoutes(RouteLocatorBuilder b) {
        return b.routes()
                .route("drivers", r -> r.path("/api/drivers/**").uri("lb://Drivers"))
                .route("users", r -> r.path("/api/users/**").uri("lb://Users"))
                .route("vehicles", r -> r.path("/vmapi/**").uri("lb://Vehicles"))
                .route("orders-packages", r -> r.path("/api/orders/**", "/api/packages/**").uri("lb://orders-packages-service"))
                .route("storage", r -> r.path("/api/warehouses/**", "/api/bays/**", "/api/allocations/**", "/api/audit-logs/**").uri("lb://Storage"))
                .route("deliveries-routes", r -> r.path("/api/routes/**").uri("lb://Deliveries"))
                .route("deliveries", r -> r.path("/api/deliveries/**").uri("lb://Deliveries"))
                .route("notifications", r -> r.path("/api/notifications/**").uri("lb://Notifications"))
                .build();
    }

    @Bean
    public CorsWebFilter corsWebFilter() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:4200"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }
}
