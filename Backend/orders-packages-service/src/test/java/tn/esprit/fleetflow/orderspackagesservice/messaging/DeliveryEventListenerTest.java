package tn.esprit.fleetflow.orderspackagesservice.messaging;

import java.lang.reflect.Proxy;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import tn.esprit.fleetflow.orderspackagesservice.client.UserClient;
import tn.esprit.fleetflow.orderspackagesservice.domain.OrderStatus;
import tn.esprit.fleetflow.orderspackagesservice.domain.PackageStatus;
import tn.esprit.fleetflow.orderspackagesservice.domain.ShipmentOrder;
import tn.esprit.fleetflow.orderspackagesservice.repository.PackageRepository;
import tn.esprit.fleetflow.orderspackagesservice.repository.ShipmentOrderRepository;
import tn.esprit.fleetflow.orderspackagesservice.service.OrderService;

import static org.junit.jupiter.api.Assertions.assertEquals;

class DeliveryEventListenerTest {

    @Test
    void deliveryEventsAdvanceOrderAndPackageStatuses() {
        ShipmentOrder order = ShipmentOrder.builder()
                .id(810001L)
                .orderDate(LocalDateTime.now())
                .origin("Test origin")
                .destination("Test destination")
                .status(OrderStatus.CONFIRMED)
                .build();
        tn.esprit.fleetflow.orderspackagesservice.domain.Package shipmentPackage =
                tn.esprit.fleetflow.orderspackagesservice.domain.Package.builder()
                        .barcode("PKG-ISOLATED-DELIVERY-EVENT-TEST")
                        .weight(1.0)
                        .length(1.0)
                        .width(1.0)
                        .height(1.0)
                        .status(PackageStatus.REGISTERED)
                        .build();
        order.addPackage(shipmentPackage);

        ShipmentOrderRepository orders = proxy(ShipmentOrderRepository.class, (method, args) -> {
            if (method.equals("findById")) return Optional.of(order);
            if (method.equals("save")) return order;
            return null;
        });
        PackageRepository packages = proxy(PackageRepository.class, (method, args) -> null);
        UserClient users = proxy(UserClient.class, (method, args) -> null);
        DeliveryEventListener listener = new DeliveryEventListener(
                new OrderService(orders, packages, users));

        listener.onDeliveryStatusChanged(new DeliveryStatusChanged(
                null, null, order.getId(), "IN_PROGRESS", Instant.now()));
        assertEquals(OrderStatus.IN_TRANSIT, order.getStatus());
        assertEquals(PackageStatus.IN_TRANSIT, shipmentPackage.getStatus());

        listener.onDeliveryStatusChanged(new DeliveryStatusChanged(
                null, null, order.getId(), "DELIVERED", Instant.now()));
        assertEquals(OrderStatus.DELIVERED, order.getStatus());
        assertEquals(PackageStatus.DELIVERED, shipmentPackage.getStatus());
    }

    @Test
    void unknownDeliveryStatusDoesNotChangeOrder() {
        ShipmentOrder order = ShipmentOrder.builder()
                .id(810002L)
                .orderDate(LocalDateTime.now())
                .origin("Test origin")
                .destination("Test destination")
                .status(OrderStatus.CONFIRMED)
                .build();
        ShipmentOrderRepository orders = proxy(ShipmentOrderRepository.class, (method, args) -> {
            if (method.equals("findById")) return Optional.of(order);
            if (method.equals("save")) return order;
            return null;
        });
        OrderService service = new OrderService(orders,
                proxy(PackageRepository.class, (method, args) -> null),
                proxy(UserClient.class, (method, args) -> null));

        new DeliveryEventListener(service).onDeliveryStatusChanged(new DeliveryStatusChanged(
                null, null, order.getId(), "CANCELLED", Instant.now()));

        assertEquals(OrderStatus.CONFIRMED, order.getStatus());
    }

    @SuppressWarnings("unchecked")
    private static <T> T proxy(Class<T> type, RepositoryCall call) {
        return (T) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[]{type},
                (proxy, method, args) -> call.invoke(method.getName(), args));
    }

    @FunctionalInterface
    private interface RepositoryCall {
        Object invoke(String method, Object[] args);
    }
}
