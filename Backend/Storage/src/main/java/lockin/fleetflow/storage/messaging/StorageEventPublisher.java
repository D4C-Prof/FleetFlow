package lockin.fleetflow.storage.messaging;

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
public class StorageEventPublisher {

    private final RabbitTemplate rabbitTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publishPackageAllocated(PackageAllocatedEvent event) {
        try {
            rabbitTemplate.convertAndSend(
                    StorageRabbitConfig.EXCHANGE,
                    StorageRabbitConfig.PACKAGE_ALLOCATED_KEY,
                    event);
            log.info("Published {} for package {} (barcode={}) in warehouse {} bay {}",
                    StorageRabbitConfig.PACKAGE_ALLOCATED_KEY,
                    event.idPackage(),
                    event.packageBarcode(),
                    event.warehouseName(),
                    event.bayCode());
        } catch (AmqpException ex) {
            log.warn("Could not publish {} for package {}: {}",
                    StorageRabbitConfig.PACKAGE_ALLOCATED_KEY,
                    event.idPackage(),
                    ex.getMessage());
        }
    }
}
