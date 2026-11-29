package lockin.fleetflow.users.exception;

public class DuplicateEmailException extends RuntimeException {

    public DuplicateEmailException(String email) {
        super("Cet email est déjà utilisé : " + email);
    }
}
