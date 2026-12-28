package lockin.fleetflow.returns.dto;

import lockin.fleetflow.returns.domain.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ReturnRequestDTO(
        UUID id,
        String rmaNumber,
        Long orderId,
        Long packageId,
        String packageBarcode,
        String customerId,
        UUID deliveryId,
        UUID assignedDriverId,
        Long targetWarehouseId,
        Long targetStorageBayId,
        ReturnType returnType,
        ReturnReason reason,
        String description,
        ReturnStatus status,
        ReturnDisposition disposition,
        RefundStatus refundStatus,
        BigDecimal refundAmount,
        String inspectionNotes,
        String inspectedBy,
        LocalDateTime inspectedAt,
        LocalDateTime requestedAt,
        LocalDateTime receivedAt,
        LocalDateTime updatedAt,
        List<ReturnItemDTO> items
) {}
