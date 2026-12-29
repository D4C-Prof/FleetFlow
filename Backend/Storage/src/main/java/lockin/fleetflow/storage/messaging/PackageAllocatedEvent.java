package lockin.fleetflow.storage.messaging;

import java.time.LocalDateTime;

public record PackageAllocatedEvent(
        Long idPackage,
        String packageBarcode,
        Long warehouseId,
        String warehouseName,
        String bayCode,
        LocalDateTime allocatedAt
) {
}
