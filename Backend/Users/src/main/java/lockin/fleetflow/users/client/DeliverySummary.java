package lockin.fleetflow.users.client;

import java.util.UUID;

public record DeliverySummary(UUID id, String status) {

    public boolean isUnfinished() {
        return "PENDING".equals(status) || "IN_PROGRESS".equals(status);
    }
}
