package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ShipmentOrderDTO(
        Long id,
        UUID customerId,
        LocalDateTime orderDate,
        String origin,
        String destination,
        OrderStatus status,
        Double totalWeight,
        List<PackageDTO> packages
) {}

