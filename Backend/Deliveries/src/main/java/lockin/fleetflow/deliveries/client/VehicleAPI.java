package lockin.fleetflow.deliveries.client;

import lockin.fleetflow.deliveries.client.dto.VehicleDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** MS3 Vehicles (servlet path /vmapi). Mirrors VehicleController (/vmapi/vehicles). */
@FeignClient(name = "${fleetflow.clients.vehicles.name:Vehicles}",
        url = "${fleetflow.clients.vehicles.url:}", path = "/vmapi/vehicles")
public interface VehicleAPI {

    @GetMapping("/{id}")
    VehicleDTO getVehicle(@PathVariable("id") String id);
}
