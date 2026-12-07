package lockin.fleetflow.deliveries.client.dto;

/** Subset of MS1 (orders-packages-service) ShipmentOrder that MS5 needs. Status kept as String: tolerant to renamed values. */
public record OrderDTO(Long id, Long customerId, String origin, String destination, String status, Double totalWeight) {
}
