package lockin.fleetflow.drivers.client;

import lockin.fleetflow.drivers.dto.MaintenanceDTO;
import lockin.fleetflow.drivers.dto.MaintenanceStatus;
import lockin.fleetflow.drivers.dto.MaintenanceType;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@FeignClient(
        name = "${fleetflow.clients.vehicles.name:Vehicles}",
        url = "${fleetflow.clients.vehicles.url:}",
        contextId = "maintenancesClient",
        path = "/vmapi/maintenances"
)
public interface IMaintenancesClient {

    @GetMapping
    ResponseEntity<List<MaintenanceDTO>> getAllMaintenances(
            @RequestParam(value = "status", required = false) MaintenanceStatus status,
            @RequestParam(value = "type", required = false) MaintenanceType type);

    @GetMapping("/{id}")
    ResponseEntity<MaintenanceDTO> getMaintenanceById(@PathVariable("id") String id);

    @GetMapping("/vehicle/{vehicleId}")
    ResponseEntity<List<MaintenanceDTO>> getMaintenancesByVehicleId(@PathVariable("vehicleId") String vehicleId);

    @PostMapping
    ResponseEntity<MaintenanceDTO> createMaintenance(@RequestBody MaintenanceDTO maintenanceDTO);
}

