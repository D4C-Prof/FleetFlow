package lockin.fleetflow.users.dto;

import jakarta.validation.constraints.*;
import lockin.fleetflow.users.domain.Role;

public record UserRequest(
        @NotBlank(message = "Le prénom est obligatoire")
        @Size(max = 100, message = "Le prénom ne doit pas dépasser 100 caractères")
        String firstName,

        @NotBlank(message = "Le nom est obligatoire")
        @Size(max = 100, message = "Le nom ne doit pas dépasser 100 caractères")
        String lastName,

        @NotBlank(message = "L'email est obligatoire")
        @Email(message = "Le format de l'email est invalide")
        @Size(max = 255, message = "L'email ne doit pas dépasser 255 caractères")
        String email,

        @Pattern(regexp = "^\\+?[0-9]{8,15}$",
                message = "Le téléphone doit contenir 8 à 15 chiffres, avec un + facultatif au début")
        String phone,

        @NotNull(message = "Le rôle est obligatoire")
        Role role
) {
}
