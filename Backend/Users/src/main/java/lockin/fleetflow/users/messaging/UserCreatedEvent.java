package lockin.fleetflow.users.messaging;

import lockin.fleetflow.users.domain.Role;

import java.util.UUID;

// Contenu du message envoyé quand un utilisateur est créé
public record UserCreatedEvent(UUID userId, String firstName, String email, Role role) {
}
