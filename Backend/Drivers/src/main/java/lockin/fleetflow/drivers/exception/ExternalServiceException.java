package lockin.fleetflow.drivers.exception;

/** Raised when an upstream microservice call fails or is unavailable. */
public class ExternalServiceException extends RuntimeException {
    public ExternalServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}

