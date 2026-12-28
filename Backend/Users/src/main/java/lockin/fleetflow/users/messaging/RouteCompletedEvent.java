package lockin.fleetflow.users.messaging;

import java.time.Instant;
import java.util.UUID;

// Message publié par Deliveries quand une tournée est terminée
public record RouteCompletedEvent(UUID routeId, UUID driverId, String vehicleId, Instant occurredAt) {
}
