package lockin.fleetflow.drivers.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.service.IDeliveryIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Tag(name = "Driver Deliveries", description = "Driver deliveries, status updates, incidents, and statistics via Deliveries microservice")
@RestController
@RequiredArgsConstructor
@RequestMapping("/deliveries")
public class DriverDeliveryController {

    private final IDeliveryIntegrationService deliveryIntegrationService;

    @Operation(summary = "Get all deliveries assigned to a driver")
    @GetMapping("/driver/{driverId}")
    public List<DeliveryDTO> getDriverDeliveries(@PathVariable Long driverId) {
        return deliveryIntegrationService.getDriverDeliveries(driverId);
    }

    @Operation(summary = "Async: Get all deliveries assigned to a driver")
    @GetMapping("/driver/{driverId}/async")
    public CompletableFuture<List<DeliveryDTO>> getDriverDeliveriesAsync(@PathVariable Long driverId) {
        return deliveryIntegrationService.getDriverDeliveriesAsync(driverId);
    }

    @Operation(summary = "Get delivery performance statistics of a driver")
    @GetMapping("/driver/{driverId}/statistics")
    public DeliveryStatisticsDTO getDriverStatistics(@PathVariable Long driverId) {
        return deliveryIntegrationService.getDriverStatistics(driverId);
    }

    @Operation(summary = "Async: Get delivery performance statistics of a driver")
    @GetMapping("/driver/{driverId}/statistics/async")
    public CompletableFuture<DeliveryStatisticsDTO> getDriverStatisticsAsync(@PathVariable Long driverId) {
        return deliveryIntegrationService.getDriverStatisticsAsync(driverId);
    }

    @Operation(summary = "Async: Aggregate driver deliveries, routes, and statistics in parallel")
    @GetMapping("/driver/{driverId}/dashboard/async")
    public CompletableFuture<DriverDeliveryDashboardDTO> getDriverDashboardAsync(@PathVariable Long driverId) {
        return deliveryIntegrationService.getDriverDashboardAsync(driverId);
    }

    @Operation(summary = "Update delivery status as the assigned driver")
    @PutMapping("/{id}/status")
    public DeliveryDTO updateDeliveryStatus(
            @PathVariable UUID id,
            @RequestHeader("X-User-Id") Long driverId,
            @Valid @RequestBody StatusUpdateRequest request) {
        return deliveryIntegrationService.updateDeliveryStatus(id, driverId, request);
    }

    @Operation(summary = "Report an incident on a delivery as the assigned driver")
    @PostMapping("/{id}/incidents")
    @ResponseStatus(HttpStatus.CREATED)
    public IncidentDTO reportIncident(
            @PathVariable UUID id,
            @RequestHeader("X-User-Id") Long driverId,
            @Valid @RequestBody IncidentRequest request) {
        return deliveryIntegrationService.reportDeliveryIncident(id, driverId, request);
    }

    @Operation(summary = "List incidents reported on a delivery")
    @GetMapping("/{id}/incidents")
    public List<IncidentDTO> getDeliveryIncidents(@PathVariable UUID id) {
        return deliveryIntegrationService.getDeliveryIncidents(id);
    }

    @Operation(summary = "Get route progress for a delivery")
    @GetMapping("/{id}/progress")
    public RouteProgressDTO getDeliveryProgress(@PathVariable UUID id) {
        return deliveryIntegrationService.getDeliveryProgress(id);
    }
}

