package lockin.fleetflow.users.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;
import java.util.UUID;

// name = nom du service dans Eureka ; path inclut le context-path /api de Deliveries
@FeignClient(name = "Deliveries", path = "/api/deliveries")
public interface DeliveryClient {

    @GetMapping("/driver/{driverId}")
    List<DeliverySummary> findByDriver(@PathVariable("driverId") UUID driverId);
}
