package lockin.fleetflow.deliveries.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

// driverId = id of the driver in MS4 (Drivers, long); vehicleId = id of the vehicle in MS3 (Vehicles, Mongo string)
public record AssignRequest(
        @NotNull(message = "driverId is mandatory") Long driverId,
        @NotBlank(message = "vehicleId is mandatory") String vehicleId) {
}
