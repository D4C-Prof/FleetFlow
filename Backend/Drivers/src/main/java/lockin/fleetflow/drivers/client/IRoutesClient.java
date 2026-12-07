package lockin.fleetflow.drivers.client;

import lockin.fleetflow.drivers.dto.DeliveryDTO;
import lockin.fleetflow.drivers.dto.RouteDTO;
import lockin.fleetflow.drivers.dto.RouteProgressDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

import java.util.List;
import java.util.UUID;

@FeignClient(
        name = "${fleetflow.clients.deliveries.name:Deliveries}",
        url = "${fleetflow.clients.deliveries.url:}",
        contextId = "routesClient",
        path = "/api/routes"
)
public interface IRoutesClient {

    @GetMapping
    List<RouteDTO> findAll();

    @GetMapping("/{id}")
    RouteDTO getRoute(@PathVariable("id") UUID id);

    @GetMapping("/{id}/deliveries")
    List<DeliveryDTO> getRouteDeliveries(@PathVariable("id") UUID id);

    @GetMapping("/{id}/progress")
    RouteProgressDTO getRouteProgress(@PathVariable("id") UUID id);

    @PostMapping("/{id}/start")
    RouteDTO startRoute(@PathVariable("id") UUID id);
}

