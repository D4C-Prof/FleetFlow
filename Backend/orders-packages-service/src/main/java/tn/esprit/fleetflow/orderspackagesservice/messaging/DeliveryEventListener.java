package tn.esprit.fleetflow.orderspackagesservice.messaging;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.fleetflow.orderspackagesservice.service.OrderService;

@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "fleetflow.messaging.enabled", havingValue = "true", matchIfMissing = true)
public class DeliveryEventListener {
    private final OrderService orderService;

    @RabbitListener(queues = DeliveryEventConfiguration.QUEUE)
    @Transactional
    public void onDeliveryStatusChanged(DeliveryStatusChanged event) {
        if (event == null) return;
        try {
            orderService.applyDeliveryStatus(event.orderId(), event.status());
        } catch (RuntimeException exception) {
            log.error("Could not apply delivery status for order {}: {}", event.orderId(), exception.getMessage());
            throw exception;
        }
    }
}
