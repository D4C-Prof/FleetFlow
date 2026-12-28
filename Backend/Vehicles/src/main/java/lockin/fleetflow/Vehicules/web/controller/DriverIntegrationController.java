package lockin.fleetflow.Vehicules.web.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lockin.fleetflow.Vehicules.services.IDriverIntegrationService;
import lockin.fleetflow.Vehicules.web.dto.DriverAssignmentDTO;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@Slf4j
@Tag(name = "Drivers Integration", description = "Endpoints demonstrating OpenFeign calls from Vehicles to Drivers")
@RestController
@RequestMapping("/vehicles/drivers")
@RequiredArgsConstructor
public class DriverIntegrationController {

    private final IDriverIntegrationService driverIntegrationService;

    @Operation(summary = "Sync: Get a driver assignment by ID",
            description = "Calls Drivers microservice synchronously via OpenFeign")
    @GetMapping("/assignments/{id}")
    public ResponseEntity<DriverAssignmentDTO> getAssignmentSync(@PathVariable long id) {
        log.info("[CONTROLLER-SYNC] Handling request on thread: {}", Thread.currentThread().getName());
        return ResponseEntity.ok(driverIntegrationService.getAssignmentByIdSync(id));
    }

    @Operation(summary = "Async: Get all driver assignments",
            description = "Calls Drivers microservice asynchronously via @Async + OpenFeign")
    @GetMapping("/assignments/async")
    public CompletableFuture<ResponseEntity<List<DriverAssignmentDTO>>> getAllAssignmentsAsync() {
        log.info("[CONTROLLER-ASYNC] Handling request on thread: {}", Thread.currentThread().getName());
        return driverIntegrationService.getAllAssignmentsAsync()
                .thenApply(ResponseEntity::ok);
    }
}
