package lockin.fleetflow.deliveries.event;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MessagingConfig {

    /** Topic exchange: consumers bind their own queue with the routing keys they care about. */
    @Bean
    public TopicExchange deliveriesExchange() {
        return new TopicExchange(DeliveryEvents.EXCHANGE, true, false);
    }

    /** Events travel as JSON, not Java serialization, so any service/language can read them. */
    @Bean
    public MessageConverter jsonMessageConverter() {
        return new JacksonJsonMessageConverter();
    }
}
