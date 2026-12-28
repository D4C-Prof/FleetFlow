package lockin.fleetflow.returns.messaging;

import lockin.fleetflow.returns.domain.ReturnEventLog;
import lockin.fleetflow.returns.domain.ReturnRequest;
import lockin.fleetflow.returns.repository.IReturnEventLogRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;

@Slf4j
@Component
public class ReturnEventPublisher {

    private final ApplicationEventPublisher applicationEventPublisher;
    private final IReturnEventLogRepository eventLogRepo;
    private final ObjectProvider<RabbitTemplate> rabbitTemplateProvider;
    private final ObjectMapper objectMapper;
    private final Executor asyncExecutor;
    private final boolean rabbitEnabled;
    private final String exchangeName;

    public ReturnEventPublisher(
            ApplicationEventPublisher applicationEventPublisher,
            IReturnEventLogRepository eventLogRepo,
            ObjectProvider<RabbitTemplate> rabbitTemplateProvider,
            ObjectMapper objectMapper,
            @Qualifier("returnAsyncExecutor") Executor asyncExecutor,
            @Value("${fleetflow.messaging.rabbitmq.enabled:false}") boolean rabbitEnabled,
            @Value("${fleetflow.messaging.rabbitmq.exchange:fleetflow.returns.exchange}") String exchangeName) {
        this.applicationEventPublisher = applicationEventPublisher;
        this.eventLogRepo = eventLogRepo;
        this.rabbitTemplateProvider = rabbitTemplateProvider;
        this.objectMapper = objectMapper;
        this.asyncExecutor = asyncExecutor;
        this.rabbitEnabled = rabbitEnabled;
        this.exchangeName = exchangeName;
    }

    public void publish(ReturnRequest r, String eventType) {
        String summary = String.format(
                "rma=%s,type=%s,reason=%s,status=%s,disposition=%s,refund=%s,orderId=%s",
                r.getRmaNumber(), r.getReturnType(), r.getReason(), r.getStatus(),
                r.getDisposition(), r.getRefundStatus(), r.getOrderId());

        ReturnEventLog logEntry = eventLogRepo.save(ReturnEventLog.builder()
                .returnId(r.getId())
                .rmaNumber(r.getRmaNumber())
                .eventType(eventType)
                .transport(rabbitEnabled ? "RABBITMQ+ASYNC_BUS" : "ASYNC_EVENT_BUS")
                .payload(summary)
                .processingStatus("QUEUED")
                .build());

        ReturnDomainEvent event = new ReturnDomainEvent(
                logEntry.getId(),
                r.getId(),
                r.getRmaNumber(),
                eventType,
                r.getReturnType(),
                r.getReason(),
                r.getStatus(),
                r.getDisposition(),
                r.getRefundStatus(),
                r.getOrderId(),
                r.getPackageId(),
                r.getPackageBarcode(),
                r.getTargetStorageBayId(),
                r.calculateTotalVolume(),
                LocalDateTime.now()
        );

        // 1. In-process asynchronous Spring event (executed on returnAsyncExecutor after commit)
        applicationEventPublisher.publishEvent(event);

        // 2. Optional RabbitMQ AMQP async broker dispatch
        if (rabbitEnabled) {
            RabbitTemplate rabbitTemplate = rabbitTemplateProvider.getIfAvailable();
            if (rabbitTemplate != null) {
                String routingKey = "return." + eventType.toLowerCase();
                CompletableFuture.runAsync(() -> {
                    try {
                        String json = objectMapper.writeValueAsString(event);
                        rabbitTemplate.convertAndSend(exchangeName, routingKey, json);
                        log.info("Published RabbitMQ return event [{}] for RMA {}", routingKey, event.rmaNumber());
                    } catch (Exception ex) {
                        log.warn("Failed to publish RabbitMQ return event [{}] for RMA {}: {}",
                                routingKey, event.rmaNumber(), ex.getMessage());
                    }
                }, asyncExecutor);
            }
        }
    }
}
