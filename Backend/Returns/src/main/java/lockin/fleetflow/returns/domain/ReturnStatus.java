package lockin.fleetflow.returns.domain;

public enum ReturnStatus {
    REQUESTED,
    APPROVED,
    REJECTED,
    PICKUP_SCHEDULED,
    IN_TRANSIT_BACK,
    RECEIVED_AT_WAREHOUSE,
    INSPECTED,
    RESTOCKED,
    REFUNDED,
    CLOSED,
    CANCELLED;

    public boolean canMoveTo(ReturnStatus next) {
        if (next == null || next == this) {
            return false;
        }
        return switch (this) {
            case REQUESTED -> next == APPROVED || next == REJECTED || next == CANCELLED;
            case APPROVED -> next == PICKUP_SCHEDULED || next == RECEIVED_AT_WAREHOUSE || next == CANCELLED;
            case PICKUP_SCHEDULED -> next == IN_TRANSIT_BACK || next == RECEIVED_AT_WAREHOUSE || next == CANCELLED;
            case IN_TRANSIT_BACK -> next == RECEIVED_AT_WAREHOUSE;
            case RECEIVED_AT_WAREHOUSE -> next == INSPECTED;
            case INSPECTED -> next == RESTOCKED || next == REFUNDED || next == CLOSED;
            case RESTOCKED -> next == REFUNDED || next == CLOSED;
            case REFUNDED -> next == CLOSED;
            case REJECTED, CANCELLED, CLOSED -> false;
        };
    }
}
