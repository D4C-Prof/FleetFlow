package lockin.fleetflow.drivers.dto;

import jakarta.validation.constraints.NotNull;
import lockin.fleetflow.drivers.domain.AssignmentHistory;
import lockin.fleetflow.drivers.domain.AssignmentStatus;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AssignmentDTO
{
    private Long idDriAss;
    @NotNull(message = "Driver is mandatory")
    private UUID idDriver;
    @NotNull(message = "Vehicle is mandatory")
    private Long idVehicle;
    @NotNull(message = "Start date is mandatory")
    private LocalDateTime startDate;
    @NotNull(message = "End date is mandatory")
    private LocalDateTime endDate;
    @NotNull(message = "Assignment status is mandatory")
    private AssignmentStatus status;
    private List<AssignmentHistory> assHis;
}
