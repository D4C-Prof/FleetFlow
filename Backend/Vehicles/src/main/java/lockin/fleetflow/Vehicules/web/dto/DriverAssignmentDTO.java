package lockin.fleetflow.Vehicules.web.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "DTO representing a driver assignment fetched from the Drivers microservice")
public class DriverAssignmentDTO {

    private long idDriAss;
    private String idDriver;
    private String idVehicle;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private String status;
}
