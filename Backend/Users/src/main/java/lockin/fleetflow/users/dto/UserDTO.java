package lockin.fleetflow.users.dto;

import lockin.fleetflow.users.domain.Role;
import lockin.fleetflow.users.domain.User;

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
        int completedRoutes,
        LocalDateTime createdAt
) {
    public static UserDTO from(User user) {
        return new UserDTO(user.getId(), user.getFirstName(), user.getLastName(), user.getEmail(),
                user.getPhone(), user.getRole(), user.isActive(), user.getCompletedRoutes(), user.getCreatedAt());
    }
}
