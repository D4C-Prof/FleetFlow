package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.client.IMaintenancesClient;
import lockin.fleetflow.drivers.client.IVehiclesClient;
import lockin.fleetflow.drivers.client.RemoteServiceCaller;
import lockin.fleetflow.drivers.dto.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

@Slf4j
@Service
@RequiredArgsConstructor
public class VehicleIntegrationServiceImpl implements IVehicleIntegrationService {

    private final IVehiclesClient vehiclesClient;
    private final IMaintenancesClient maintenancesClient;
    private final RemoteServiceCaller remoteCaller;
    @Qualifier("driversTaskExecutor")
    private final Executor driversTaskExecutor;

    @Override
    public List<VehicleDTO> getAllVehicles(VehicleStatus status, String brand) {
        if (status != null) {
            return remoteCaller.call("Vehicles", "Vehicles by status " + status,
                    () -> vehiclesClient.getAllVehiclesByAvailability(status).getBody());
        }
        if (brand != null && !brand.isBlank()) {
            return remoteCaller.call("Vehicles", "Vehicles by brand " + brand,
                    () -> vehiclesClient.getVehiclesByBrand(brand).getBody());
        }
        return remoteCaller.call("Vehicles", "Vehicles", () -> vehiclesClient.getAllVehicles().getBody());
    }

    @Override
    public List<VehicleDTO> getAvailableVehicles() {
        return getAllVehicles(VehicleStatus.Available, null);
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<List<VehicleDTO>> getAvailableVehiclesAsync() {
        log.info("[ASYNC] Fetching available vehicles on thread: {}", Thread.currentThread().getName());
        return CompletableFuture.completedFuture(getAvailableVehicles());
    }

    @Override
    public VehicleDTO getVehicleById(String vehicleId) {
        return remoteCaller.call("Vehicles", "Vehicle " + vehicleId,
                () -> vehiclesClient.getVehicleById(vehicleId).getBody());
    }

    @Override
    public VehicleDTO getVehicleByRegistration(String registration) {
        return remoteCaller.call("Vehicles", "Vehicle registration " + registration,
                () -> vehiclesClient.getVehicleByRegistration(registration).getBody());
    }

    @Override
    public List<MaintenanceDTO> getMaintenances(MaintenanceStatus status, MaintenanceType type) {
        return remoteCaller.call("Vehicles", "Maintenances",
                () -> maintenancesClient.getAllMaintenances(status, type).getBody());
    }

    @Override
    public List<MaintenanceDTO> getMaintenancesByVehicleId(String vehicleId) {
        getVehicleById(vehicleId);
        return remoteCaller.call("Vehicles", "Maintenances for vehicle " + vehicleId,
                () -> maintenancesClient.getMaintenancesByVehicleId(vehicleId).getBody());
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<VehicleReadinessDTO> getVehicleReadinessAsync(String vehicleId) {
        log.info("[ASYNC] Checking readiness for vehicle {} in parallel on thread: {}",
                vehicleId, Thread.currentThread().getName());
        CompletableFuture<VehicleDTO> vehicleFuture = CompletableFuture.supplyAsync(
                () -> getVehicleById(vehicleId), driversTaskExecutor);
        CompletableFuture<List<MaintenanceDTO>> maintFuture = CompletableFuture.supplyAsync(
                () -> remoteCaller.call("Vehicles", "Maintenances for vehicle " + vehicleId,
                        () -> maintenancesClient.getMaintenancesByVehicleId(vehicleId).getBody()),
                driversTaskExecutor);

        CompletableFuture.allOf(vehicleFuture, maintFuture);
        VehicleDTO vehicle = remoteCaller.joinUnwrapped(vehicleFuture);
        List<MaintenanceDTO> maintenances = remoteCaller.joinUnwrapped(maintFuture);
        boolean ongoing = maintenances.stream().anyMatch(m -> m.getStatus() == MaintenanceStatus.IN_PROGRESS);
        boolean ready = vehicle.getStatus() == VehicleStatus.Available && !ongoing;
        return CompletableFuture.completedFuture(new VehicleReadinessDTO(vehicle, maintenances, ongoing, ready));
    }

    @Override
    public MaintenanceDTO reportMaintenance(String vehicleId, MaintenanceDTO maintenanceDTO) {
        getVehicleById(vehicleId);
        maintenanceDTO.setVehicleId(vehicleId);
        return remoteCaller.call("Vehicles", "Create maintenance for vehicle " + vehicleId,
                () -> maintenancesClient.createMaintenance(maintenanceDTO).getBody());
    }
}

