package lockin.fleetflow.deliveries.event;

import lockin.fleetflow.deliveries.domain.DeliveryStatus;
import lockin.fleetflow.deliveries.domain.IncidentType;

import java.time.Instant;
import java.util.UUID;

/**
 * Integration events published by MS5. They are plain records: the services raise them as Spring
 * events, and {@link DeliveryEventPublisher} sends them to RabbitMQ once the transaction has committed.
 * Other services only know these JSON payloads, never our entities.
 */
public final class DeliveryEvents {

    private DeliveryEvents() {
    }

    // routing keys on the "fleetflow.deliveries" topic exchange
    public static final String EXCHANGE = "fleetflow.deliveries";
    public static final String DELIVERY_STATUS_CHANGED = "delivery.status.changed";
    public static final String ROUTE_COMPLETED = "route.completed";
    public static final String ROUTE_CANCELLED = "route.cancelled";
    public static final String INCIDENT_REPORTED = "incident.reported";

    /** For MS1 Orders: the shipment status of an order changed. */
    public record DeliveryStatusChanged(UUID deliveryId, UUID routeId, Long orderId,
                                        DeliveryStatus status, Instant occurredAt) {
    }

    /** For MS4 Drivers and MS3 Vehicles: the driver and the vehicle are free again. */
    public record RouteCompleted(UUID routeId, UUID driverId, String vehicleId, Instant occurredAt) {
    }

    /** Same consumers as RouteCompleted. */
    public record RouteCancelled(UUID routeId, UUID driverId, String vehicleId, Instant occurredAt) {
    }

    /** Optional, for alerts. */
    public record IncidentReported(UUID deliveryId, Long orderId, IncidentType type,
                                   UUID reportedBy, Instant occurredAt) {
    }
}
