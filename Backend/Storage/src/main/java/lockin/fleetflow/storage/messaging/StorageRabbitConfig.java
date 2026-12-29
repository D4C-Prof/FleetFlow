package lockin.fleetflow.storage.messaging;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class StorageRabbitConfig {

    public static final String EXCHANGE = "fleetflow.events";
    public static final String PACKAGE_ALLOCATED_KEY = "storage.package.allocated";
    public static final String PACKAGE_ALLOCATED_QUEUE = "orders.package-allocated";

    @Bean
    TopicExchange fleetflowExchange() {
        return new TopicExchange(EXCHANGE);
    }

    @Bean
    Queue packageAllocatedQueue() {
        return new Queue(PACKAGE_ALLOCATED_QUEUE, true);
    }

    @Bean
    Binding packageAllocatedBinding(Queue packageAllocatedQueue, TopicExchange fleetflowExchange) {
        return BindingBuilder.bind(packageAllocatedQueue).to(fleetflowExchange).with(PACKAGE_ALLOCATED_KEY);
    }

    @Bean
    MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
