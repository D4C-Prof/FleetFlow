package lockin.fleetflow.deliveries.client;

import lockin.fleetflow.deliveries.client.dto.OrderDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * MS1 Orders & Packages. Resolved through Eureka by service name; set
 * fleetflow.clients.orders.url to call a fixed URL instead (local tests without Eureka).
 * Mirrors OrderController (/api/orders). If MS1 changes its API, only this file and ExternalServices change.
 */
@FeignClient(name = "${fleetflow.clients.orders.name:orders-packages-service}",
        url = "${fleetflow.clients.orders.url:}", path = "/api/orders")
public interface OrderAPI {

    @GetMapping("/{id}")
    OrderDTO getOrder(@PathVariable("id") Long id);
}
