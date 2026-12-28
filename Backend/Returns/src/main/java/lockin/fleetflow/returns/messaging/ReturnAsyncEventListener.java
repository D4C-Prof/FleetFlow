package lockin.fleetflow.returns.messaging;

import lockin.fleetflow.returns.repository.IReturnEventLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReturnAsyncEventListener {

    private final IReturnEventLogRepository eventLogRepo;

    @Async("returnAsyncExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void handleReturnEvent(ReturnDomainEvent event) {
        log.info("[ASYNC] Processing return event={} rma={} status={} disposition={} thread={}",
                event.eventType(), event.rmaNumber(), event.status(),
                event.disposition(), Thread.currentThread().getName());

        eventLogRepo.findById(event.logId()).ifPresent(entry -> {
            entry.setProcessingStatus("PROCESSED");
            entry.setProcessedAt(LocalDateTime.now());
            eventLogRepo.save(entry);
        });
    }
}
