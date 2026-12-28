package lockin.fleetflow.returns.client.dto;

import java.util.UUID;

public record UserSummaryDTO(
        UUID id,
        String firstName,
        String lastName,
        String email,
        String role,
        boolean active
) {}
