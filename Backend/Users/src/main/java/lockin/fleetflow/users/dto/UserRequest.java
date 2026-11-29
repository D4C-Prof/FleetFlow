package lockin.fleetflow.users.dto;

import lockin.fleetflow.users.domain.Role;

public record UserRequest(
        String firstName,
        String lastName,
        String email,
        String phone,
        Role role
) {
}
