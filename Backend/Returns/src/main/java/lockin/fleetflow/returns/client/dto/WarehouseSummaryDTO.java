package lockin.fleetflow.returns.client.dto;

import java.math.BigDecimal;

public record WarehouseSummaryDTO(
        Long id,
        String name,
        String city,
        BigDecimal capacity,
        String status
) {}
