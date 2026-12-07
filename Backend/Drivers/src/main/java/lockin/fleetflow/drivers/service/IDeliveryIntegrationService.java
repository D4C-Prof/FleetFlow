package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.dto.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

public interface IDeliveryIntegrationService {
    List<DeliveryDTO> getDriverDeliveries(Long driverId);
    CompletableFuture<List<DeliveryDTO>> getDriverDeliveriesAsync(Long driverId);
    DeliveryStatisticsDTO getDriverStatistics(Long driverId);
    CompletableFuture<DeliveryStatisticsDTO> getDriverStatisticsAsync(Long driverId);
    CompletableFuture<DriverDeliveryDashboardDTO> getDriverDashboardAsync(Long driverId);
    DeliveryDTO updateDeliveryStatus(UUID deliveryId, Long driverId, StatusUpdateRequest request);
    IncidentDTO reportDeliveryIncident(UUID deliveryId, Long driverId, IncidentRequest request);
    List<IncidentDTO> getDeliveryIncidents(UUID deliveryId);
    RouteProgressDTO getDeliveryProgress(UUID deliveryId);

    List<RouteDTO> getDriverRoutes(Long driverId);
    CompletableFuture<List<RouteDTO>> getDriverRoutesAsync(Long driverId);
    RouteDTO getRouteById(UUID routeId);
    List<DeliveryDTO> getRouteDeliveries(UUID routeId);
    RouteProgressDTO getRouteProgress(UUID routeId);
    RouteDTO startRoute(UUID routeId);

    ShipmentOrderDTO getOrderById(Long orderId);
    OrderTrackingDTO trackOrder(Long orderId);
    PackageDTO getPackageByBarcode(String barcode);
}

