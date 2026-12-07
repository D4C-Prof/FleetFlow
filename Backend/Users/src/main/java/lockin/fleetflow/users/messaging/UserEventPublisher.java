package lockin.fleetflow.users.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class UserEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    // Envoi seulement après l'enregistrement réussi dans la base
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishUserCreated(UserCreatedEvent event) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.EXCHANGE, RabbitConfig.USER_CREATED_KEY, event);
            log.info("Message user.created envoyé pour l'utilisateur {}", event.userId());
        } catch (AmqpException ex) {
            // La création reste valide même si RabbitMQ est indisponible
            log.warn("Message user.created non envoyé pour {} : {}", event.userId(), ex.getMessage());
        }
    }
}
