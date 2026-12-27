package lockin.fleetflow.deliveries.client.dto;

import java.util.UUID;

public record OrderDTO(
        Long id,
        UUID customerId,
        String origin,
        String destination,
        String status,
        Double totalWeight
) {
}