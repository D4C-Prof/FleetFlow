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
    public RouteLocator gatewayRoutes(RouteLocatorBuilder b)
    {
        return b.routes()
                .route("drivers", r -> r.path("/drivers/**").uri("lb://drivers"))
                .route("users", r -> r.path("/api/users/**").uri("lb://users"))
                .route("Vehicles", r -> r.path( "/vmapi/**").uri("lb://Vehicles"))
                .route("deliveries-routes", r -> r.path("/api/routes/**").uri("lb://deliveries"))
                .route("deliveries", r -> r.path("/api/deliveries/**").uri("lb://deliveries"))
                .route("returns", r -> r.path("/api/returns/**").uri("lb://Returns"))
                .build();
    }
}
