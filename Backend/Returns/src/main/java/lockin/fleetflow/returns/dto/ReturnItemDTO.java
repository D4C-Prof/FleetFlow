package lockin.fleetflow.returns.dto;

import lockin.fleetflow.returns.domain.ItemCondition;

import java.math.BigDecimal;

public record ReturnItemDTO(
        Long id,
        String productSku,
        String productName,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal occupiedVolume,
        ItemCondition itemCondition,
        String problemDetails
) {}
