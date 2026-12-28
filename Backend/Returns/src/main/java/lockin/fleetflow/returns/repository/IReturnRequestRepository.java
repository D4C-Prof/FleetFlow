package lockin.fleetflow.returns.repository;

import lockin.fleetflow.returns.domain.ReturnReason;
import lockin.fleetflow.returns.domain.ReturnRequest;
import lockin.fleetflow.returns.domain.ReturnStatus;
import lockin.fleetflow.returns.domain.ReturnType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IReturnRequestRepository extends JpaRepository<ReturnRequest, UUID> {

    Optional<ReturnRequest> findByRmaNumber(String rmaNumber);

    List<ReturnRequest> findByStatus(ReturnStatus status);

    List<ReturnRequest> findByReturnType(ReturnType returnType);

    List<ReturnRequest> findByCustomerId(String customerId);

    List<ReturnRequest> findByOrderId(Long orderId);

    long countByStatus(ReturnStatus status);

    long countByReturnType(ReturnType returnType);

    long countByReason(ReturnReason reason);
}
