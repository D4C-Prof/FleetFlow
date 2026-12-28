package tn.esprit.fleetflow.orderspackagesservice.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record StorageAllocationResponse(
    Long id,
    Long idPackage,
    String packageBarcode,
    LocalDateTime allocatedAt,
    LocalDateTime releasedAt,
    BigDecimal occupiedVolume,
    Long storageBayId,
    String bayCode,
    Long warehouseId,
    String warehouseName,
    boolean active
) {}
