package lockin.fleetflow.drivers.client;


import lockin.fleetflow.drivers.dto.VehicleDTO;
import lockin.fleetflow.drivers.dto.VehicleStatus;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@FeignClient("Vehicles")
public interface IVehiclesClient {
    @GetMapping("/vmapi/vehicles")
    ResponseEntity<List<VehicleDTO>> getAllVehicles();

    @GetMapping("/vmapi/vehicles")
    ResponseEntity<List<VehicleDTO>> getAllVehiclesByAvailability(@RequestParam("status") VehicleStatus vs);

    @PutMapping("/vmapi/vehicles/{id}")
    ResponseEntity<VehicleDTO> updateVehicle(@PathVariable("id") String id,@RequestBody VehicleDTO vd);

}
