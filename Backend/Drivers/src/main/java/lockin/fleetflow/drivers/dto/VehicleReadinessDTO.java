package lockin.fleetflow.drivers.dto;

import java.util.List;

/** Combined vehicle and maintenance readiness check for driver assignment. */
public record VehicleReadinessDTO(
        VehicleDTO vehicle,
        List<MaintenanceDTO> maintenances,
        boolean hasOngoingMaintenance,
        boolean readyForAssignment
) {}
