package lockin.fleetflow.deliveries.event;

import lockin.fleetflow.deliveries.event.DeliveryEvents.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends the events to RabbitMQ AFTER the database transaction has committed, so we never announce
 * something that was rolled back. If the broker is down we log and move on: the business change is
 * already saved and must not fail because of messaging (an outbox could make this reliable later).
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "fleetflow.messaging.enabled", havingValue = "true", matchIfMissing = true)
public class DeliveryEventPublisher {

    private final RabbitTemplate rabbit;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(DeliveryStatusChanged event) {
        send(DeliveryEvents.DELIVERY_STATUS_CHANGED, event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(RouteCompleted event) {
        send(DeliveryEvents.ROUTE_COMPLETED, event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(RouteCancelled event) {
        send(DeliveryEvents.ROUTE_CANCELLED, event);
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void on(IncidentReported event) {
        send(DeliveryEvents.INCIDENT_REPORTED, event);
    }

    private void send(String routingKey, Object event) {
        try {
            rabbit.convertAndSend(DeliveryEvents.EXCHANGE, routingKey, event);
            log.info("Published {} {}", routingKey, event);
        } catch (RuntimeException e) {
            log.error("Could not publish {} (broker unavailable?): {}", routingKey, e.getMessage());
        }
    }
}
