package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;
import java.util.List;

public record ShipmentOrderDTO(
        Long id,
        Long customerId,
        LocalDateTime orderDate,
        String origin,
        String destination,
        OrderStatus status,
        Double totalWeight,
        List<PackageDTO> packages
) {}

