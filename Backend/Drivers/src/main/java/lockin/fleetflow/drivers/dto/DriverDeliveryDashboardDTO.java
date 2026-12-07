package lockin.fleetflow.drivers.dto;

import java.util.List;

/** Aggregated driver deliveries, routes, and statistics fetched in parallel from Deliveries. */
public record DriverDeliveryDashboardDTO(
        Long driverId,
        List<DeliveryDTO> deliveries,
        List<RouteDTO> routes,
        DeliveryStatisticsDTO statistics
) {}
