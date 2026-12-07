package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;

public record IncidentDTO(
        IncidentType type,
        String description,
        LocalDateTime reportedAt,
        Long reportedBy
) {}

