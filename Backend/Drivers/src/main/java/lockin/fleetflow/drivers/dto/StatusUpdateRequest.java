package lockin.fleetflow.drivers.dto;

import jakarta.validation.constraints.NotNull;

public record StatusUpdateRequest(
        @NotNull(message = "status is mandatory") DeliveryStatus status
) {}

