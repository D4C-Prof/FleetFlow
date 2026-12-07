package lockin.fleetflow.drivers.dto;

import java.util.List;

public record OrderTrackingDTO(
        Long orderId,
        OrderStatus orderStatus,
        String origin,
        String destination,
        Double totalWeight,
        List<PackageDTO> packages
) {}

