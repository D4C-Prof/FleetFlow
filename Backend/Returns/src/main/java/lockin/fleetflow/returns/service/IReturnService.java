package lockin.fleetflow.returns.service;

import lockin.fleetflow.returns.domain.ReturnEventLog;
import lockin.fleetflow.returns.domain.ReturnStatus;
import lockin.fleetflow.returns.domain.ReturnType;
import lockin.fleetflow.returns.dto.*;

import java.util.List;
import java.util.UUID;

public interface IReturnService {

    ReturnRequestDTO createReturn(CreateReturnRequest request);

    List<ReturnRequestDTO> findAll(ReturnStatus status, ReturnType returnType, String customerId, Long orderId);

    ReturnRequestDTO findById(UUID id);

    ReturnRequestDTO findByRmaNumber(String rmaNumber);

    ReturnRequestDTO approveReturn(UUID id);

    ReturnRequestDTO rejectReturn(UUID id, String reasonNotes);

    ReturnRequestDTO schedulePickup(UUID id, SchedulePickupRequest request);

    ReturnRequestDTO markReceivedAtWarehouse(UUID id);

    ReturnRequestDTO inspectReturn(UUID id, InspectReturnRequest request);

    ReturnRequestDTO markRefunded(UUID id);

    ReturnRequestDTO updateStatus(UUID id, ReturnStatus nextStatus);

    ReturnRequestDTO cancelReturn(UUID id);

    ReturnStatisticsDTO getStatistics();

    List<ReturnEventLog> getAllEventLogs();

    List<ReturnEventLog> getEventLogsForReturn(UUID returnId);
}
