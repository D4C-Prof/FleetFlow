package lockin.fleetflow.deliveries.client.dto;

import java.util.UUID;

/** Subset of MS1 (orders-packages-service) ShipmentOrder that MS5 needs. Status kept as String: tolerant to renamed values. */
public record OrderDTO(Long id, UUID customerId, String origin, String destination, String status, Double totalWeight) {
}
