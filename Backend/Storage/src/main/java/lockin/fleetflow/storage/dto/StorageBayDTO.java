package lockin.fleetflow.storage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lockin.fleetflow.storage.domain.BayStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StorageBayDTO {
    private Long id;

    @NotBlank(message = "Bay code is mandatory")
    private String bayCode;

    @NotNull(message = "Bay capacity is mandatory")
    @DecimalMin(value = "0.01", message = "Bay capacity must be greater than zero")
    private BigDecimal capacity;

    private BigDecimal occupiedCapacity;
    private BigDecimal availableCapacity;
    private BayStatus status;

    @NotNull(message = "Warehouse ID is mandatory")
    private Long warehouseId;

    private String warehouseName;
    private Long performedBy;
}
