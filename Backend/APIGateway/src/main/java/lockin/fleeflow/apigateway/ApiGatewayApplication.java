package lockin.fleeflow.apigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;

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
                .route("orders-packages", r -> r.path("/api/orders/**", "/api/packages/**", "/api/integration/**").uri("lb://orders-packages-service"))
                .route("storage", r -> r.path("/api/warehouses/**", "/api/bays/**", "/api/allocations/**", "/api/audit-logs/**").uri("lb://Storage"))
                .route("deliveries-routes", r -> r.path("/api/routes/**").uri("lb://Deliveries"))
                .route("deliveries", r -> r.path("/api/deliveries/**").uri("lb://Deliveries"))
                .build();
    }
}
