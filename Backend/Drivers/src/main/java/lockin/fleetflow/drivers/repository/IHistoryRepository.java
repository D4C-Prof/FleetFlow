package lockin.fleetflow.drivers.repository;

import lockin.fleetflow.drivers.domain.AssignmentHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface IHistoryRepository extends JpaRepository<AssignmentHistory, Long> {
    List<AssignmentHistory> findByAssignmentIdDriAss(Long idDriAss);
}
