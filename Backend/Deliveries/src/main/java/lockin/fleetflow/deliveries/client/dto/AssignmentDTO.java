package lockin.fleetflow.deliveries.client.dto;

import java.time.LocalDateTime;
import java.util.UUID;

/** Subset of MS4 (Drivers) AssignmentDTO. status is e.g. Planned, Active, Completed, Cancelled. */
public record AssignmentDTO(Long idDriAss, UUID idDriver, String idVehicle,
                            LocalDateTime startDate, LocalDateTime endDate, String status) {
}
