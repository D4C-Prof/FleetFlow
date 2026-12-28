package lockin.fleetflow.returns.dto;

import java.util.Map;

public record ReturnStatisticsDTO(
        long totalReturns,
        Map<String, Long> byStatus,
        Map<String, Long> byType,
        Map<String, Long> byReason
) {}
