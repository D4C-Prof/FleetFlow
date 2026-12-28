package lockin.fleetflow.returns.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record SchedulePickupRequest(
        @NotNull(message = "driverId is required") UUID driverId,
        Long targetWarehouseId,
        Long targetStorageBayId
) {}
