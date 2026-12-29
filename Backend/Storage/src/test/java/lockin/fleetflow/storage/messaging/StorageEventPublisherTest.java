package lockin.fleetflow.storage.messaging;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.MessageConverter;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class StorageEventPublisherTest {

    @Mock
    private RabbitTemplate rabbitTemplate;

    @InjectMocks
    private StorageEventPublisher publisher;

    private final PackageAllocatedEvent event = new PackageAllocatedEvent(
            1001L,
            "PKG-1001",
            1L,
            "Tunis Warehouse",
            "A-01",
            LocalDateTime.of(2026, 12, 29, 15, 0, 0));

    @Test
    void publishSendsEventToFleetflowExchange() {
        publisher.publishPackageAllocated(event);

        verify(rabbitTemplate).convertAndSend(
                StorageRabbitConfig.EXCHANGE,
                StorageRabbitConfig.PACKAGE_ALLOCATED_KEY,
                event);
    }

    @Test
    void publishDoesNotFailWhenRabbitMqIsDown() {
        doThrow(new AmqpException("broker unavailable")).when(rabbitTemplate)
                .convertAndSend(
                        StorageRabbitConfig.EXCHANGE,
                        StorageRabbitConfig.PACKAGE_ALLOCATED_KEY,
                        event);

        assertDoesNotThrow(() -> publisher.publishPackageAllocated(event));
    }

    @Test
    void jsonMessageConverterSerializesEvent() {
        MessageConverter converter = new StorageRabbitConfig().jsonMessageConverter();
        Message message = converter.toMessage(event, new MessageProperties());
        String json = new String(message.getBody(), StandardCharsets.UTF_8);

        assertTrue(json.contains("\"idPackage\":1001"));
        assertTrue(json.contains("\"packageBarcode\":\"PKG-1001\""));
        assertTrue(json.contains("\"warehouseName\":\"Tunis Warehouse\""));
        assertTrue(json.contains("\"bayCode\":\"A-01\""));
    }
}
