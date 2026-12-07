package lockin.fleetflow.drivers.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.*;

import java.math.BigDecimal;
import java.util.Date;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "Vehicle maintenance record from Vehicles microservice")
public class MaintenanceDTO {

    private String id;
    private String vehicleId;

    @NotNull(message = "Maintenance type is mandatory")
    private MaintenanceType type;

    private String description;

    @NotNull(message = "Maintenance date is mandatory")
    private Date maintenanceDate;

    @NotNull(message = "Cost is mandatory")
    @PositiveOrZero(message = "Cost must be zero or positive")
    private BigDecimal cost;

    @NotNull(message = "Maintenance status is mandatory")
    private MaintenanceStatus status;
}

