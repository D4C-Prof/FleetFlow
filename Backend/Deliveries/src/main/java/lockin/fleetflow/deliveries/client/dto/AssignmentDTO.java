package lockin.fleetflow.deliveries.client.dto;

import java.time.LocalDateTime;

/** Subset of MS4 (Drivers) AssignmentDTO. status is e.g. Planned, Active, Completed, Cancelled. */
public record AssignmentDTO(Long idDriAss, Long idDriver, Long idVehicle,
                            LocalDateTime startDate, LocalDateTime endDate, String status) {
}
