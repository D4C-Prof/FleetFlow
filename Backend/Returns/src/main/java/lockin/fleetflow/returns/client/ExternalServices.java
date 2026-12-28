package lockin.fleetflow.returns.client;

import feign.FeignException;
import lockin.fleetflow.returns.client.dto.*;
import lockin.fleetflow.returns.domain.ReturnType;
import lockin.fleetflow.returns.exception.BusinessRuleException;
import lockin.fleetflow.returns.exception.ExternalServiceException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;

/**
 * Synchronous OpenFeign integration layer (anti-corruption layer) with teammate microservices.
 * Set fleetflow.clients.enabled=false to run Returns in standalone mode without downstream services.
 */
@Slf4j
@Component
public class ExternalServices {

    private final OrderClient orderClient;
    private final StorageClient storageClient;
    private final DeliveryClient deliveryClient;
    private final UserClient userClient;

    private final boolean ordersEnabled;
    private final boolean storageEnabled;
    private final boolean deliveriesEnabled;
    private final boolean usersEnabled;

    @Autowired
    public ExternalServices(
            OrderClient orderClient,
            StorageClient storageClient,
            DeliveryClient deliveryClient,
            UserClient userClient,
            @Value("${fleetflow.clients.enabled:true}") boolean enabled,
            @Value("${fleetflow.clients.orders.enabled:true}") boolean ordersEnabled,
            @Value("${fleetflow.clients.storage.enabled:true}") boolean storageEnabled,
            @Value("${fleetflow.clients.deliveries.enabled:true}") boolean deliveriesEnabled,
            @Value("${fleetflow.clients.users.enabled:true}") boolean usersEnabled) {
        this.orderClient = orderClient;
        this.storageClient = storageClient;
        this.deliveryClient = deliveryClient;
        this.userClient = userClient;
        this.ordersEnabled = enabled && ordersEnabled;
        this.storageEnabled = enabled && storageEnabled;
        this.deliveriesEnabled = enabled && deliveriesEnabled;
        this.usersEnabled = enabled && usersEnabled;
    }

    public void assertOrderAllowsReturn(Long orderId, ReturnType returnType) {
        if (!ordersEnabled || orderId == null) {
            return;
        }
        OrderSummaryDTO order = call("Orders", "Order " + orderId, () -> orderClient.getOrder(orderId));
        if (returnType == ReturnType.CLIENT_RETURN && "CANCELLED".equalsIgnoreCase(order.status())) {
            throw new BusinessRuleException("Order " + orderId + " is CANCELLED and cannot be returned by client");
        }
    }

    public Optional<PackageSummaryDTO> fetchPackageByBarcode(String barcode) {
        if (!ordersEnabled || barcode == null || barcode.isBlank()) {
            return Optional.empty();
        }
        PackageSummaryDTO pkg = call("Orders", "Package " + barcode, () -> orderClient.getPackageByBarcode(barcode));
        return Optional.of(pkg);
    }

    public void assertWarehouseActive(Long warehouseId) {
        if (!storageEnabled || warehouseId == null) {
            return;
        }
        WarehouseSummaryDTO warehouse = call("Storage", "Warehouse " + warehouseId,
                () -> storageClient.getWarehouse(warehouseId));
        if ("Inactive".equalsIgnoreCase(warehouse.status())) {
            throw new BusinessRuleException("Target warehouse " + warehouseId + " is Inactive");
        }
    }

    public void restockPackage(Long storageBayId, Long packageId, String packageBarcode, BigDecimal volume) {
        if (!storageEnabled || storageBayId == null || packageId == null) {
            log.info("Skipping synchronous Storage restock (storageEnabled={}, bayId={}, packageId={})",
                    storageEnabled, storageBayId, packageId);
            return;
        }
        BigDecimal safeVolume = (volume != null && volume.compareTo(BigDecimal.ZERO) > 0) ? volume : BigDecimal.ONE;
        AllocatePackageDTO req = new AllocatePackageDTO(storageBayId, packageId, packageBarcode, safeVolume, null);
        call("Storage", "Allocate package " + packageId, () -> storageClient.allocatePackage(req));
    }

    public void assertDriverExists(UUID driverId) {
        if (driverId == null) {
            return;
        }
        if (usersEnabled) {
            UserSummaryDTO user = call("Users", "Driver " + driverId, () -> userClient.getUser(driverId));
            if (!user.active()) {
                throw new BusinessRuleException("Driver " + driverId + " is not active");
            }
            if (!"DRIVER".equalsIgnoreCase(user.role())) {
                throw new BusinessRuleException("User " + driverId + " does not have DRIVER role");
            }
        }
        if (deliveriesEnabled) {
            List<DeliverySummaryDTO> deliveries = call("Deliveries", "Driver deliveries " + driverId,
                    () -> deliveryClient.getDriverDeliveries(driverId));
            log.debug("Driver {} currently has {} deliveries", driverId, deliveries != null ? deliveries.size() : 0);
        }
    }

    private <T> T call(String service, String what, Supplier<T> request) {
        try {
            T result = request.get();
            if (result == null) {
                throw new BusinessRuleException(what + " not found in " + service + " service");
            }
            return result;
        } catch (FeignException.NotFound e) {
            throw new BusinessRuleException(what + " not found in " + service + " service");
        } catch (BusinessRuleException e) {
            throw e;
        } catch (RuntimeException e) {
            throw new ExternalServiceException(service + " service is unavailable or returned an error", e);
        }
    }
}
