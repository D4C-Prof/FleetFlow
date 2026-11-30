package lockin.fleetflow.drivers.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record UserDTO(
        UUID id,
        String firstName,
        String lastName,
        String email,
        String phone,
        Role role,
        boolean active,
        LocalDateTime createdAt
) {}
