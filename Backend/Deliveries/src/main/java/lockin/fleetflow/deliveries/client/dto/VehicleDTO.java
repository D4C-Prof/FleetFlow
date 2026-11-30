package lockin.fleetflow.deliveries.client.dto;

/** Subset of MS3 (Vehicles) VehicleDTO. The id is a Mongo string; status is e.g. Available, inUse, OutOfService. */
public record VehicleDTO(String id, String registration, String brand, String model, String status) {
}
