package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record RouteDTO(
        UUID id,
        Long driverId,
        String vehicleId,
        AddressDTO origin,
        LocalDateTime scheduledDate,
        Double estimatedDistance,
        RouteStatus status,
        List<DeliveryDTO> deliveries
) {}

