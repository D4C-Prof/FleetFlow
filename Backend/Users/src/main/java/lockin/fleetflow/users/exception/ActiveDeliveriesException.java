package lockin.fleetflow.users.exception;

public class ActiveDeliveriesException extends RuntimeException {

    public ActiveDeliveriesException() {
        super("Ce chauffeur a encore des livraisons non terminées");
    }
}
