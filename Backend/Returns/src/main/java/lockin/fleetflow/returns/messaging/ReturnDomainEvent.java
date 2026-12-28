package lockin.fleetflow.returns.messaging;

import lockin.fleetflow.returns.domain.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record ReturnDomainEvent(
        UUID logId,
        UUID returnId,
        String rmaNumber,
        String eventType,
        ReturnType returnType,
        ReturnReason reason,
        ReturnStatus status,
        ReturnDisposition disposition,
        RefundStatus refundStatus,
        Long orderId,
        Long packageId,
        String packageBarcode,
        Long targetStorageBayId,
        BigDecimal totalVolume,
        LocalDateTime occurredAt
) {}
