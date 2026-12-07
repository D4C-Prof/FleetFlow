package lockin.fleetflow.drivers.service;

import lockin.fleetflow.drivers.client.IDeliveriesClient;
import lockin.fleetflow.drivers.client.IOrdersClient;
import lockin.fleetflow.drivers.client.IRoutesClient;
import lockin.fleetflow.drivers.client.RemoteServiceCaller;
import lockin.fleetflow.drivers.dto.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

@Slf4j
@Service
@RequiredArgsConstructor
public class DeliveryIntegrationServiceImpl implements IDeliveryIntegrationService {

    private final IDeliveriesClient deliveriesClient;
    private final IRoutesClient routesClient;
    private final IOrdersClient ordersClient;
    private final RemoteServiceCaller remoteCaller;
    @Qualifier("driversTaskExecutor")
    private final Executor driversTaskExecutor;

    @Override
    public List<DeliveryDTO> getDriverDeliveries(Long driverId) {
        return remoteCaller.call("Deliveries", "Deliveries for driver " + driverId,
                () -> deliveriesClient.getDriverDeliveries(driverId));
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<List<DeliveryDTO>> getDriverDeliveriesAsync(Long driverId) {
        log.info("[ASYNC] Fetching deliveries for driver {} on thread: {}",
                driverId, Thread.currentThread().getName());
        return CompletableFuture.completedFuture(getDriverDeliveries(driverId));
    }

    @Override
    public DeliveryStatisticsDTO getDriverStatistics(Long driverId) {
        return remoteCaller.call("Deliveries", "Statistics for driver " + driverId,
                () -> deliveriesClient.getDriverStatistics(driverId));
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<DeliveryStatisticsDTO> getDriverStatisticsAsync(Long driverId) {
        log.info("[ASYNC] Fetching statistics for driver {} on thread: {}",
                driverId, Thread.currentThread().getName());
        return CompletableFuture.completedFuture(getDriverStatistics(driverId));
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<DriverDeliveryDashboardDTO> getDriverDashboardAsync(Long driverId) {
        log.info("[ASYNC] Aggregating delivery dashboard for driver {} in parallel on thread: {}",
                driverId, Thread.currentThread().getName());
        CompletableFuture<List<DeliveryDTO>> deliveriesFuture = CompletableFuture.supplyAsync(
                () -> getDriverDeliveries(driverId), driversTaskExecutor);
        CompletableFuture<List<RouteDTO>> routesFuture = CompletableFuture.supplyAsync(
                () -> getDriverRoutes(driverId), driversTaskExecutor);
        CompletableFuture<DeliveryStatisticsDTO> statsFuture = CompletableFuture.supplyAsync(
                () -> getDriverStatistics(driverId), driversTaskExecutor);

        CompletableFuture.allOf(deliveriesFuture, routesFuture, statsFuture);
        return CompletableFuture.completedFuture(new DriverDeliveryDashboardDTO(
                driverId,
                remoteCaller.joinUnwrapped(deliveriesFuture),
                remoteCaller.joinUnwrapped(routesFuture),
                remoteCaller.joinUnwrapped(statsFuture)));
    }

    @Override
    public DeliveryDTO updateDeliveryStatus(UUID deliveryId, Long driverId, StatusUpdateRequest request) {
        return remoteCaller.call("Deliveries", "Delivery " + deliveryId,
                () -> deliveriesClient.updateDeliveryStatus(deliveryId, driverId, request));
    }

    @Override
    public IncidentDTO reportDeliveryIncident(UUID deliveryId, Long driverId, IncidentRequest request) {
        return remoteCaller.call("Deliveries", "Incident for delivery " + deliveryId,
                () -> deliveriesClient.reportIncident(deliveryId, driverId, request));
    }

    @Override
    public List<IncidentDTO> getDeliveryIncidents(UUID deliveryId) {
        return remoteCaller.call("Deliveries", "Incidents for delivery " + deliveryId,
                () -> deliveriesClient.getDeliveryIncidents(deliveryId));
    }

    @Override
    public RouteProgressDTO getDeliveryProgress(UUID deliveryId) {
        return remoteCaller.call("Deliveries", "Progress for delivery " + deliveryId,
                () -> deliveriesClient.getDeliveryProgress(deliveryId));
    }

    @Override
    public List<RouteDTO> getDriverRoutes(Long driverId) {
        List<RouteDTO> allRoutes = remoteCaller.call("Deliveries", "Routes", routesClient::findAll);
        return allRoutes.stream()
                .filter(route -> driverId.equals(route.driverId()))
                .toList();
    }

    @Override
    @Async("driversTaskExecutor")
    public CompletableFuture<List<RouteDTO>> getDriverRoutesAsync(Long driverId) {
        log.info("[ASYNC] Fetching routes for driver {} on thread: {}",
                driverId, Thread.currentThread().getName());
        return CompletableFuture.completedFuture(getDriverRoutes(driverId));
    }

    @Override
    public RouteDTO getRouteById(UUID routeId) {
        return remoteCaller.call("Deliveries", "Route " + routeId,
                () -> routesClient.getRoute(routeId));
    }

    @Override
    public List<DeliveryDTO> getRouteDeliveries(UUID routeId) {
        return remoteCaller.call("Deliveries", "Deliveries for route " + routeId,
                () -> routesClient.getRouteDeliveries(routeId));
    }

    @Override
    public RouteProgressDTO getRouteProgress(UUID routeId) {
        return remoteCaller.call("Deliveries", "Progress for route " + routeId,
                () -> routesClient.getRouteProgress(routeId));
    }

    @Override
    public RouteDTO startRoute(UUID routeId) {
        return remoteCaller.call("Deliveries", "Start route " + routeId,
                () -> routesClient.startRoute(routeId));
    }

    @Override
    public ShipmentOrderDTO getOrderById(Long orderId) {
        return remoteCaller.call("Orders", "Order " + orderId,
                () -> ordersClient.getOrderById(orderId).getBody());
    }

    @Override
    public OrderTrackingDTO trackOrder(Long orderId) {
        return remoteCaller.call("Orders", "Order tracking " + orderId,
                () -> ordersClient.trackOrder(orderId).getBody());
    }

    @Override
    public PackageDTO getPackageByBarcode(String barcode) {
        return remoteCaller.call("Orders", "Package " + barcode,
                () -> ordersClient.getPackageByBarcode(barcode).getBody());
    }
}

