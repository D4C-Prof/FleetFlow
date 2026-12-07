package lockin.fleetflow.drivers.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message, long number) {
        super("Could not find " + message + ". ID Problem: " + number);
    }

    public ResourceNotFoundException(String resource, Object id) {
        super("Could not find " + resource + ". ID Problem: " + id);
    }

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
