package lockin.fleetflow.drivers.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lockin.fleetflow.drivers.dto.DriverProfileDTO;
import lockin.fleetflow.drivers.dto.UserDTO;
import lockin.fleetflow.drivers.service.IDriverIntegrationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

@Tag(name = "Driver Directory (Users)", description = "Driver accounts and profiles retrieved from Users microservice")
@RestController
@RequiredArgsConstructor
@RequestMapping("/users")
public class DriverUserController {

    private final IDriverIntegrationService driverIntegrationService;

    @Operation(summary = "List all registered drivers from Users service")
    @GetMapping
    public List<UserDTO> getAllDrivers(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return driverIntegrationService.getAllDrivers(activeOnly);
    }

    @Operation(summary = "Async: List all registered drivers from Users service")
    @GetMapping("/async")
    public CompletableFuture<List<UserDTO>> getAllDriversAsync(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return driverIntegrationService.getAllDriversAsync(activeOnly);
    }

    @Operation(summary = "Get a driver account by ID")
    @GetMapping("/{id}")
    public UserDTO getDriverById(@PathVariable UUID id) {
        return driverIntegrationService.getDriverById(id);
    }

    @Operation(summary = "Get driver profile with vehicle assignment history")
    @GetMapping("/{id}/profile")
    public DriverProfileDTO getDriverProfile(@PathVariable UUID id) {
        return driverIntegrationService.getDriverProfile(id);
    }

    @Operation(summary = "Async: Get driver profile with vehicle assignment history in parallel")
    @GetMapping("/{id}/profile/async")
    public CompletableFuture<DriverProfileDTO> getDriverProfileAsync(@PathVariable UUID id) {
        return driverIntegrationService.getDriverProfileAsync(id);
    }
}

