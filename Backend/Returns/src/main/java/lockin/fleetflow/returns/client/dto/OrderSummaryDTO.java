package lockin.fleetflow.returns.client.dto;

public record OrderSummaryDTO(
        Long id,
        Long customerId,
        String origin,
        String destination,
        String status,
        Double totalWeight
) {}
