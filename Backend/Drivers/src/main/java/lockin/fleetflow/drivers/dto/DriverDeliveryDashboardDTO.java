package lockin.fleetflow.drivers.dto;

import java.util.List;
import java.util.UUID;

/** Aggregated driver deliveries, routes, and statistics fetched in parallel from Deliveries. */
public record DriverDeliveryDashboardDTO(
        UUID driverId,
        List<DeliveryDTO> deliveries,
        List<RouteDTO> routes,
        DeliveryStatisticsDTO statistics
) {}
