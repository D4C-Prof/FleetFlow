package lockin.fleetflow.users.client;

import java.util.UUID;

// Seuls les champs utiles de la réponse de Deliveries ; les autres sont ignorés
public record DeliverySummary(UUID id, String status) {

    public boolean isUnfinished() {
        return "PENDING".equals(status) || "IN_PROGRESS".equals(status);
    }
}
