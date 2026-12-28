package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.dto.*;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

public interface IDeliveryIntegrationService {
    List<DeliveryDTO> getDriverDeliveries(UUID driverId);
    CompletableFuture<List<DeliveryDTO>> getDriverDeliveriesAsync(UUID driverId);
    DeliveryStatisticsDTO getDriverStatistics(UUID driverId);
    CompletableFuture<DeliveryStatisticsDTO> getDriverStatisticsAsync(UUID driverId);
    CompletableFuture<DriverDeliveryDashboardDTO> getDriverDashboardAsync(UUID driverId);
    DeliveryDTO updateDeliveryStatus(UUID deliveryId, UUID driverId, StatusUpdateRequest request);
    IncidentDTO reportDeliveryIncident(UUID deliveryId, UUID driverId, IncidentRequest request);
    List<IncidentDTO> getDeliveryIncidents(UUID deliveryId);
    RouteProgressDTO getDeliveryProgress(UUID deliveryId);

    List<RouteDTO> getDriverRoutes(UUID driverId);
    CompletableFuture<List<RouteDTO>> getDriverRoutesAsync(UUID driverId);
    RouteDTO getRouteById(UUID routeId);
    List<DeliveryDTO> getRouteDeliveries(UUID routeId);
    RouteProgressDTO getRouteProgress(UUID routeId);
    RouteDTO startRoute(UUID routeId);

    ShipmentOrderDTO getOrderById(Long orderId);
    OrderTrackingDTO trackOrder(Long orderId);
    PackageDTO getPackageByBarcode(String barcode);
}

