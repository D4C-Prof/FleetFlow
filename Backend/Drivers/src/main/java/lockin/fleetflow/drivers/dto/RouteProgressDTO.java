package lockin.fleetflow.drivers.dto;

import java.util.Map;
import java.util.UUID;

public record RouteProgressDTO(
        UUID routeId,
        RouteStatus routeStatus,
        int totalDeliveries,
        Map<DeliveryStatus, Long> countByStatus,
        double percentComplete
) {}

