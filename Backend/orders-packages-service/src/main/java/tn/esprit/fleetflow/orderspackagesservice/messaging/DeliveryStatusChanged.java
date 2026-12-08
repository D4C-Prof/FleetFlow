package tn.esprit.fleetflow.orderspackagesservice.messaging;

import java.time.Instant;
import java.util.UUID;

/** JSON contract published by MS5 Deliveries. */
public record DeliveryStatusChanged(UUID deliveryId, UUID routeId, Long orderId,
                                    String status, Instant occurredAt) {
}
