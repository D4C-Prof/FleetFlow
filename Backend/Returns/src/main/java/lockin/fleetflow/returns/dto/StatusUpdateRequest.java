package lockin.fleetflow.returns.dto;

import jakarta.validation.constraints.NotNull;
import lockin.fleetflow.returns.domain.ReturnStatus;

public record StatusUpdateRequest(
        @NotNull(message = "status is required") ReturnStatus status
) {}
