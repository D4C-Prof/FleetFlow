package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.dto.DriverProfileDTO;
import lockin.fleetflow.drivers.dto.UserDTO;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

public interface IDriverIntegrationService {
    List<UserDTO> getAllDrivers(boolean activeOnly);
    CompletableFuture<List<UserDTO>> getAllDriversAsync(boolean activeOnly);
    UserDTO getDriverById(UUID driverId);
    DriverProfileDTO getDriverProfile(UUID driverId);
    CompletableFuture<DriverProfileDTO> getDriverProfileAsync(UUID driverId);
}

