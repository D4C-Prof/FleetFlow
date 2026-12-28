package lockin.fleetflow.drivers.exception;

/** Raised when a driver, vehicle, or delivery business invariant is violated. */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}

