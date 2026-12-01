package lockin.fleetflow.storage.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AllocatePackageRequest {
    @NotNull(message = "Package ID is mandatory")
    private Long idPackage;

    private String packageBarcode;

    @NotNull(message = "Storage bay ID is mandatory")
    private Long storageBayId;

    @NotNull(message = "Occupied volume is mandatory")
    @DecimalMin(value = "0.01", message = "Occupied volume must be greater than zero")
    private BigDecimal occupiedVolume;

    private Long performedBy;
}
