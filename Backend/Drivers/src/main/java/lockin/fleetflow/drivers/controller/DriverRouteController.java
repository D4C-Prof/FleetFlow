package lockin.fleetflow.drivers.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lockin.fleetflow.drivers.dto.DeliveryDTO;
import lockin.fleetflow.drivers.dto.RouteDTO;
import lockin.fleetflow.drivers.dto.RouteProgressDTO;
import lockin.fleetflow.drivers.service.IDeliveryIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Tag(name = "Driver Routes", description = "Delivery routes assigned to drivers via Deliveries microservice")
@RestController
@RequiredArgsConstructor
@RequestMapping("/routes")
public class DriverRouteController {

    private final IDeliveryIntegrationService deliveryIntegrationService;

    @Operation(summary = "List routes assigned to a specific driver")
    @GetMapping("/driver/{driverId}")
    public List<RouteDTO> getDriverRoutes(@PathVariable UUID driverId) {
        return deliveryIntegrationService.getDriverRoutes(driverId);
    }

    @Operation(summary = "Async: List routes assigned to a specific driver")
    @GetMapping("/driver/{driverId}/async")
    public CompletableFuture<List<RouteDTO>> getDriverRoutesAsync(@PathVariable UUID driverId) {
        return deliveryIntegrationService.getDriverRoutesAsync(driverId);
    }

    @Operation(summary = "Get a route by ID")
    @GetMapping("/{id}")
    public RouteDTO getRoute(@PathVariable UUID id) {
        return deliveryIntegrationService.getRouteById(id);
    }

    @Operation(summary = "List deliveries of a route in visiting order")
    @GetMapping("/{id}/deliveries")
    public List<DeliveryDTO> getRouteDeliveries(@PathVariable UUID id) {
        return deliveryIntegrationService.getRouteDeliveries(id);
    }

    @Operation(summary = "Get completion progress of a route")
    @GetMapping("/{id}/progress")
    public RouteProgressDTO getRouteProgress(@PathVariable UUID id) {
        return deliveryIntegrationService.getRouteProgress(id);
    }

    @Operation(summary = "Start an assigned route")
    @PostMapping("/{id}/start")
    public RouteDTO startRoute(@PathVariable UUID id) {
        return deliveryIntegrationService.startRoute(id);
    }
}

