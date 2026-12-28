package lockin.fleetflow.returns.repository;

import lockin.fleetflow.returns.domain.ReturnEventLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface IReturnEventLogRepository extends JpaRepository<ReturnEventLog, UUID> {

    List<ReturnEventLog> findByReturnIdOrderByCreatedAtDesc(UUID returnId);

    List<ReturnEventLog> findAllByOrderByCreatedAtDesc();
}
