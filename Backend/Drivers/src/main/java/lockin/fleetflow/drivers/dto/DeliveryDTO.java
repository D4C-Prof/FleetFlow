package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record DeliveryDTO(
        UUID id,
        UUID routeId,
        Long orderId,
        AddressDTO deliveryAddress,
        int sequenceNumber,
        DeliveryStatus status,
        LocalDateTime arrivalTime,
        LocalDateTime deliveredAt
) {}

