package lockin.fleetflow.storage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class StorageAllocationDTO {
    private Long id;

    @NotNull(message = "Package ID is mandatory")
    private Long idPackage;

    private String packageBarcode;
    private LocalDateTime allocatedAt;
    private LocalDateTime releasedAt;

    @NotNull(message = "Occupied volume is mandatory")
    @DecimalMin(value = "0.01", message = "Occupied volume must be greater than zero")
    private BigDecimal occupiedVolume;

    @NotNull(message = "Storage bay ID is mandatory")
    private Long storageBayId;

    private String bayCode;
    private Long warehouseId;
    private String warehouseName;
    private boolean active;
}
