package lockin.fleetflow.drivers.client;


import lockin.fleetflow.drivers.dto.VehicleDTO;
import lockin.fleetflow.drivers.dto.VehicleStatus;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@FeignClient(
        name = "${fleetflow.clients.vehicles.name:Vehicles}",
        url = "${fleetflow.clients.vehicles.url:}",
        contextId = "vehiclesClient"
)
public interface IVehiclesClient {
    @GetMapping("/vmapi/vehicles")
    ResponseEntity<List<VehicleDTO>> getAllVehicles();

    @GetMapping("/vmapi/vehicles")
    ResponseEntity<List<VehicleDTO>> getAllVehiclesByAvailability(@RequestParam("status") VehicleStatus vs);

    @GetMapping("/vmapi/vehicles")
    ResponseEntity<List<VehicleDTO>> getVehiclesByBrand(@RequestParam("brand") String brand);

    @GetMapping("/vmapi/vehicles/{id}")
    ResponseEntity<VehicleDTO> getVehicleById(@PathVariable("id") String id);

    @GetMapping("/vmapi/vehicles/registration/{registration}")
    ResponseEntity<VehicleDTO> getVehicleByRegistration(@PathVariable("registration") String registration);

    @PutMapping("/vmapi/vehicles/{id}")
    ResponseEntity<VehicleDTO> updateVehicle(@PathVariable("id") String id, @RequestBody VehicleDTO vd);

}
