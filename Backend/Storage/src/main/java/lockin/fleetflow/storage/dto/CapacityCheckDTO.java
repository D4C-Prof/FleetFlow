package lockin.fleetflow.storage.dto;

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
public class CapacityCheckDTO {
    private Long warehouseId;
    private String warehouseName;
    private WarehouseStatus warehouseStatus;
    private BigDecimal totalCapacity;
    private BigDecimal allocatedBayCapacity;
    private BigDecimal occupiedCapacity;
    private BigDecimal availableCapacity;
    private BigDecimal occupancyRatePercent;
    private int totalBays;
    private int availableBays;
    private int occupiedBays;
    private int fullBays;
    private int unavailableBays;
}
