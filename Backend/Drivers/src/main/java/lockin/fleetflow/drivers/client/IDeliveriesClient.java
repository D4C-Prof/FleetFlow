package lockin.fleetflow.drivers.client;

import lockin.fleetflow.drivers.dto.*;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@FeignClient(
        name = "${fleetflow.clients.deliveries.name:Deliveries}",
        url = "${fleetflow.clients.deliveries.url:}",
        contextId = "deliveriesClient",
        path = "/api/deliveries"
)
public interface IDeliveriesClient {

    @GetMapping("/driver/{driverId}")
    List<DeliveryDTO> getDriverDeliveries(@PathVariable("driverId") UUID driverId);

    @GetMapping("/statistics")
    DeliveryStatisticsDTO getDriverStatistics(@RequestParam("driverId") UUID driverId);

    @PutMapping("/{id}/status")
    DeliveryDTO updateDeliveryStatus(
            @PathVariable("id") UUID id,
            @RequestHeader("X-User-Id") UUID driverId,
            @RequestBody StatusUpdateRequest request);

    @PostMapping("/{id}/incidents")
    IncidentDTO reportIncident(
            @PathVariable("id") UUID id,
            @RequestHeader("X-User-Id") UUID driverId,
            @RequestBody IncidentRequest request);

    @GetMapping("/{id}/incidents")
    List<IncidentDTO> getDeliveryIncidents(@PathVariable("id") UUID id);

    @GetMapping("/{id}/progress")
    RouteProgressDTO getDeliveryProgress(@PathVariable("id") UUID id);
}

