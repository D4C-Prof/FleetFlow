package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.dto.MaintenanceDTO;
import lockin.fleetflow.drivers.dto.MaintenanceStatus;
import lockin.fleetflow.drivers.dto.MaintenanceType;
import lockin.fleetflow.drivers.dto.VehicleDTO;
import lockin.fleetflow.drivers.dto.VehicleReadinessDTO;
import lockin.fleetflow.drivers.dto.VehicleStatus;

import java.util.List;
import java.util.concurrent.CompletableFuture;

public interface IVehicleIntegrationService {
    List<VehicleDTO> getAllVehicles(VehicleStatus status, String brand);
    List<VehicleDTO> getAvailableVehicles();
    CompletableFuture<List<VehicleDTO>> getAvailableVehiclesAsync();
    VehicleDTO getVehicleById(String vehicleId);
    VehicleDTO getVehicleByRegistration(String registration);
    List<MaintenanceDTO> getMaintenances(MaintenanceStatus status, MaintenanceType type);
    List<MaintenanceDTO> getMaintenancesByVehicleId(String vehicleId);
    CompletableFuture<VehicleReadinessDTO> getVehicleReadinessAsync(String vehicleId);
    MaintenanceDTO reportMaintenance(String vehicleId, MaintenanceDTO maintenanceDTO);
}

