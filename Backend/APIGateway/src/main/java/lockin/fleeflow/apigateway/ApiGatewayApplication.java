package lockin.fleeflow.apigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.web.reactive.function.client.WebClient;

@SpringBootApplication
@EnableDiscoveryClient
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }

    @Bean
    @LoadBalanced
    public WebClient.Builder loadBalancedWebClientBuilder() {
        return WebClient.builder();
    }

    @Bean
    public RouteLocator gatewayRoutes(RouteLocatorBuilder b) {
        return b.routes()
                .route("drivers", r -> r.path("/api/drivers/**").uri("lb://Drivers"))
                .route("users", r -> r.path("/api/users/**").uri("lb://Users"))
                .route("vehicles", r -> r.path("/vmapi/**").uri("lb://Vehicles"))
                .route("orders-packages", r -> r.path("/api/orders/**", "/api/packages/**", "/api/integration/**").uri("lb://orders-packages-service"))
                .route("storage", r -> r.path("/api/warehouses/**", "/api/bays/**", "/api/allocations/**", "/api/audit-logs/**").uri("lb://Storage"))
                .route("deliveries-routes", r -> r.path("/api/routes/**").uri("lb://Deliveries"))
                .route("deliveries", r -> r.path("/api/deliveries/**").uri("lb://Deliveries"))
                .route("notifications", r -> r.path("/api/notifications/**").uri("lb://Notifications"))
                // Aggregated OpenAPI docs for Swagger UI
                .route("users-openapi", r -> r.path("/v3/api-docs/users")
                        .filters(f -> f.setPath("/api/v3/api-docs"))
                        .uri("lb://Users"))
                .route("orders-openapi", r -> r.path("/v3/api-docs/orders")
                        .filters(f -> f.setPath("/v3/api-docs"))
                        .uri("lb://orders-packages-service"))
                .route("storage-openapi", r -> r.path("/v3/api-docs/storage")
                        .filters(f -> f.setPath("/api/v3/api-docs"))
                        .uri("lb://Storage"))
                .route("vehicles-openapi", r -> r.path("/v3/api-docs/vehicles")
                        .filters(f -> f.setPath("/vmapi/v3/api-docs"))
                        .uri("lb://Vehicles"))
                .route("drivers-openapi", r -> r.path("/v3/api-docs/drivers")
                        .filters(f -> f.setPath("/api/drivers/v3/api-docs"))
                        .uri("lb://Drivers"))
                .route("deliveries-openapi", r -> r.path("/v3/api-docs/deliveries")
                        .filters(f -> f.setPath("/api/v3/api-docs"))
                        .uri("lb://Deliveries"))
                .build();
    }
}
