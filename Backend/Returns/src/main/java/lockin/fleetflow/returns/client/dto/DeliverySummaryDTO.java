package lockin.fleetflow.returns.client.dto;

import java.util.UUID;

public record DeliverySummaryDTO(
        UUID id,
        Long orderId,
        String status
) {}
