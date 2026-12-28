package lockin.fleetflow.drivers.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lockin.fleetflow.drivers.dto.*;
import lockin.fleetflow.drivers.service.IVehicleIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@Tag(name = "Driver Vehicles & Maintenance", description = "Fleet vehicle availability and maintenance checks from Vehicles microservice")
@RestController
@RequiredArgsConstructor
@RequestMapping("/vehicles")
public class DriverVehicleController {

    private final IVehicleIntegrationService vehicleIntegrationService;

    @Operation(summary = "List vehicles with optional status or brand filters")
    @GetMapping
    public List<VehicleDTO> getAllVehicles(
            @RequestParam(required = false) VehicleStatus status,
            @RequestParam(required = false) String brand) {
        return vehicleIntegrationService.getAllVehicles(status, brand);
    }

    @Operation(summary = "List currently available vehicles for driver assignment")
    @GetMapping("/available")
    public List<VehicleDTO> getAvailableVehicles() {
        return vehicleIntegrationService.getAvailableVehicles();
    }

    @Operation(summary = "Async: List currently available vehicles for driver assignment")
    @GetMapping("/available/async")
    public CompletableFuture<List<VehicleDTO>> getAvailableVehiclesAsync() {
        return vehicleIntegrationService.getAvailableVehiclesAsync();
    }

    @Operation(summary = "Get a vehicle by ID")
    @GetMapping("/{id}")
    public VehicleDTO getVehicleById(@PathVariable String id) {
        return vehicleIntegrationService.getVehicleById(id);
    }

    @Operation(summary = "Async: Check vehicle availability and maintenance readiness in parallel")
    @GetMapping("/{id}/readiness/async")
    public CompletableFuture<VehicleReadinessDTO> getVehicleReadinessAsync(@PathVariable String id) {
        return vehicleIntegrationService.getVehicleReadinessAsync(id);
    }

    @Operation(summary = "Get a vehicle by registration plate")
    @GetMapping("/registration/{registration}")
    public VehicleDTO getVehicleByRegistration(@PathVariable String registration) {
        return vehicleIntegrationService.getVehicleByRegistration(registration);
    }

    @Operation(summary = "List maintenance records with optional status or type filters")
    @GetMapping("/maintenances")
    public List<MaintenanceDTO> getMaintenances(
            @RequestParam(required = false) MaintenanceStatus status,
            @RequestParam(required = false) MaintenanceType type) {
        return vehicleIntegrationService.getMaintenances(status, type);
    }

    @Operation(summary = "Get maintenance history for a vehicle")
    @GetMapping("/{vehicleId}/maintenances")
    public List<MaintenanceDTO> getMaintenancesByVehicleId(@PathVariable String vehicleId) {
        return vehicleIntegrationService.getMaintenancesByVehicleId(vehicleId);
    }

    @Operation(summary = "Report/schedule maintenance for an assigned vehicle")
    @PostMapping("/{vehicleId}/maintenances")
    @ResponseStatus(HttpStatus.CREATED)
    public MaintenanceDTO reportMaintenance(
            @PathVariable String vehicleId,
            @Valid @RequestBody MaintenanceDTO maintenanceDTO) {
        return vehicleIntegrationService.reportMaintenance(vehicleId, maintenanceDTO);
    }
}

