package lockin.fleetflow.deliveries.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

// driverId = the driver user id (MS6 Users UUID, also stored by MS4 Drivers); vehicleId = id of the vehicle in MS3 (Vehicles, Mongo string)
public record AssignRequest(
        @NotNull(message = "driverId is mandatory") UUID driverId,
        @NotBlank(message = "vehicleId is mandatory") String vehicleId) {
}
