package tn.esprit.fleetflow.orderspackagesservice.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConditionalOnProperty(name = "fleetflow.messaging.enabled", havingValue = "true", matchIfMissing = true)
public class DeliveryEventConfiguration {
    public static final String EXCHANGE = "fleetflow.deliveries";
    public static final String ROUTING_KEY = "delivery.status.changed";
    public static final String QUEUE = "orders-packages.delivery-status";

    @Bean
    TopicExchange deliveriesExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    Queue orderDeliveryStatusQueue() {
        return new Queue(QUEUE, true);
    }

    @Bean
    Binding orderDeliveryStatusBinding(Queue orderDeliveryStatusQueue, TopicExchange deliveriesExchange) {
        return BindingBuilder.bind(orderDeliveryStatusQueue).to(deliveriesExchange).with(ROUTING_KEY);
    }

    @Bean
    MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
