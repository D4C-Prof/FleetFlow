package lockin.fleetflow.returns.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lockin.fleetflow.returns.domain.ItemCondition;

import java.math.BigDecimal;

public record ReturnItemRequest(
        @NotBlank(message = "productSku is required") String productSku,
        @NotBlank(message = "productName is required") String productName,
        @NotNull(message = "quantity is required") @Positive(message = "quantity must be > 0") Integer quantity,
        @PositiveOrZero(message = "unitPrice must be >= 0") BigDecimal unitPrice,
        @PositiveOrZero(message = "occupiedVolume must be >= 0") BigDecimal occupiedVolume,
        ItemCondition itemCondition,
        String problemDetails
) {}
