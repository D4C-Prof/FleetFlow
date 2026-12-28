package tn.esprit.fleetflow.orderspackagesservice.domain;

public enum OrderStatus {
    PENDING,
    CONFIRMED,
    IN_TRANSIT,
    DELIVERED,
    CANCELLED;

    public boolean canTransitionTo(OrderStatus next) {
        return switch (this) {
            case PENDING -> next == CONFIRMED || next == IN_TRANSIT || next == CANCELLED;
            case CONFIRMED -> next == IN_TRANSIT || next == CANCELLED;
            case IN_TRANSIT -> next == DELIVERED;
            case DELIVERED, CANCELLED -> false;
        };
    }
}
