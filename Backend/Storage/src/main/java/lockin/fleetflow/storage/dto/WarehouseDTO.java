package lockin.fleetflow.storage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lockin.fleetflow.storage.domain.WarehouseStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseDTO {
    private Long id;

    @NotBlank(message = "Warehouse name is mandatory")
    private String name;

    @NotBlank(message = "Address is mandatory")
    private String address;

    @NotBlank(message = "City is mandatory")
    private String city;

    @NotNull(message = "Capacity is mandatory")
    @DecimalMin(value = "0.01", message = "Capacity must be greater than zero")
    private BigDecimal capacity;

    private WarehouseStatus status;

    private BigDecimal occupiedCapacity;
    private BigDecimal availableCapacity;
    private Integer bayCount;
    private Long performedBy;
}
