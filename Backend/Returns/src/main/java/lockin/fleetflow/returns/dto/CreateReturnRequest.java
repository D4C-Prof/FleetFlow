package lockin.fleetflow.returns.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lockin.fleetflow.returns.domain.ReturnReason;
import lockin.fleetflow.returns.domain.ReturnType;

import java.util.List;
import java.util.UUID;

public record CreateReturnRequest(
        Long orderId,
        Long packageId,
        String packageBarcode,
        String customerId,
        UUID deliveryId,
        Long targetWarehouseId,
        Long targetStorageBayId,
        @NotNull(message = "returnType is required") ReturnType returnType,
        @NotNull(message = "reason is required") ReturnReason reason,
        String description,
        @NotEmpty(message = "At least one returned item is required") List<@Valid ReturnItemRequest> items
) {}
