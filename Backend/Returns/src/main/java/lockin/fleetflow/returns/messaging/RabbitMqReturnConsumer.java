package lockin.fleetflow.returns.messaging;

import lockin.fleetflow.returns.domain.ReturnEventLog;
import lockin.fleetflow.returns.repository.IReturnEventLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "fleetflow.messaging.rabbitmq.enabled", havingValue = "true")
public class RabbitMqReturnConsumer {

    private final IReturnEventLogRepository eventLogRepo;
    private final ObjectMapper objectMapper;

    @RabbitListener(queues = "${fleetflow.messaging.rabbitmq.queue:fleetflow.returns.events.queue}")
    public void onReturnEvent(String messageJson) {
        try {
            ReturnDomainEvent event = objectMapper.readValue(messageJson, ReturnDomainEvent.class);
            log.info("[RABBITMQ-CONSUMER] Consumed return event={} rma={}", event.eventType(), event.rmaNumber());
            eventLogRepo.save(ReturnEventLog.builder()
                    .returnId(event.returnId())
                    .rmaNumber(event.rmaNumber())
                    .eventType(event.eventType() + "_CONSUMED")
                    .transport("RABBITMQ")
                    .payload(messageJson.length() > 1900 ? messageJson.substring(0, 1900) : messageJson)
                    .processingStatus("CONSUMED")
                    .processedAt(LocalDateTime.now())
                    .build());
        } catch (Exception ex) {
            log.warn("Could not parse RabbitMQ return message: {}", ex.getMessage());
        }
    }
}
