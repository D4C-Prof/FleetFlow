package lockin.fleetflow.deliveries.exception;

/** Another microservice is unreachable or answered with an error. Mapped to HTTP 503. */
public class ExternalServiceException extends RuntimeException {
    public ExternalServiceException(String message, Throwable cause) {
        super(message, cause);
    }
}
