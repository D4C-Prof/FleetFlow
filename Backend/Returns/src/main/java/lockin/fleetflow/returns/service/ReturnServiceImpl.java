package lockin.fleetflow.returns.service;

import lockin.fleetflow.returns.client.ExternalServices;
import lockin.fleetflow.returns.domain.*;
import lockin.fleetflow.returns.dto.*;
import lockin.fleetflow.returns.exception.BusinessRuleException;
import lockin.fleetflow.returns.exception.ResourceNotFoundException;
import lockin.fleetflow.returns.messaging.ReturnEventPublisher;
import lockin.fleetflow.returns.repository.IReturnEventLogRepository;
import lockin.fleetflow.returns.repository.IReturnRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class ReturnServiceImpl implements IReturnService {

    private final IReturnRequestRepository returnRepo;
    private final IReturnEventLogRepository eventLogRepo;
    private final ExternalServices externalServices;
    private final ReturnEventPublisher eventPublisher;
    private final ReturnMapper mapper;

    @Override
    public ReturnRequestDTO createReturn(CreateReturnRequest request) {
        if (request.returnType() == ReturnType.CLIENT_RETURN && request.orderId() == null) {
            throw new BusinessRuleException("orderId is required for a CLIENT_RETURN");
        }

        // Synchronous validations against teammate services
        externalServices.assertOrderAllowsReturn(request.orderId(), request.returnType());
        externalServices.assertWarehouseActive(request.targetWarehouseId());

        Long resolvedPackageId = request.packageId();
        if (resolvedPackageId == null && request.packageBarcode() != null && !request.packageBarcode().isBlank()) {
            resolvedPackageId = externalServices.fetchPackageByBarcode(request.packageBarcode())
                    .map(pkg -> pkg.id())
                    .orElse(null);
        }

        RefundStatus initialRefund = (request.returnType() == ReturnType.UNSOLD_RETURN)
                ? RefundStatus.NOT_APPLICABLE
                : RefundStatus.PENDING;

        ReturnRequest entity = ReturnRequest.builder()
                .rmaNumber(generateUniqueRma())
                .orderId(request.orderId())
                .packageId(resolvedPackageId)
                .packageBarcode(request.packageBarcode())
                .customerId(request.customerId())
                .deliveryId(request.deliveryId())
                .targetWarehouseId(request.targetWarehouseId())
                .targetStorageBayId(request.targetStorageBayId())
                .returnType(request.returnType())
                .reason(request.reason())
                .description(request.description())
                .status(ReturnStatus.REQUESTED)
                .disposition(ReturnDisposition.PENDING)
                .refundStatus(initialRefund)
                .build();

        for (ReturnItemRequest itemReq : request.items()) {
            entity.addItem(ReturnItem.builder()
                    .productSku(itemReq.productSku())
                    .productName(itemReq.productName())
                    .quantity(itemReq.quantity())
                    .unitPrice(itemReq.unitPrice())
                    .occupiedVolume(itemReq.occupiedVolume() != null ? itemReq.occupiedVolume() : BigDecimal.ONE)
                    .itemCondition(itemReq.itemCondition() != null ? itemReq.itemCondition() : ItemCondition.INTACT)
                    .problemDetails(itemReq.problemDetails())
                    .build());
        }

        if (initialRefund == RefundStatus.PENDING) {
            entity.setRefundAmount(entity.calculateTotalItemsValue());
        }

        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_REQUESTED");
        return mapper.toDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReturnRequestDTO> findAll(ReturnStatus status, ReturnType returnType, String customerId, Long orderId) {
        if (status != null) {
            return mapper.toDTOList(returnRepo.findByStatus(status));
        }
        if (returnType != null) {
            return mapper.toDTOList(returnRepo.findByReturnType(returnType));
        }
        if (customerId != null && !customerId.isBlank()) {
            return mapper.toDTOList(returnRepo.findByCustomerId(customerId));
        }
        if (orderId != null) {
            return mapper.toDTOList(returnRepo.findByOrderId(orderId));
        }
        return mapper.toDTOList(returnRepo.findAll());
    }

    @Override
    @Transactional(readOnly = true)
    public ReturnRequestDTO findById(UUID id) {
        return mapper.toDTO(getOrThrow(id));
    }

    @Override
    @Transactional(readOnly = true)
    public ReturnRequestDTO findByRmaNumber(String rmaNumber) {
        ReturnRequest entity = returnRepo.findByRmaNumber(rmaNumber)
                .orElseThrow(() -> new ResourceNotFoundException("ReturnRequest not found with rmaNumber: " + rmaNumber));
        return mapper.toDTO(entity);
    }

    @Override
    public ReturnRequestDTO approveReturn(UUID id) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(ReturnStatus.APPROVED);
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_APPROVED");
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO rejectReturn(UUID id, String reasonNotes) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(ReturnStatus.REJECTED);
        if (entity.getRefundStatus() == RefundStatus.PENDING) {
            entity.setRefundStatus(RefundStatus.REJECTED);
        }
        if (reasonNotes != null && !reasonNotes.isBlank()) {
            entity.setInspectionNotes(reasonNotes);
        }
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_REJECTED");
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO schedulePickup(UUID id, SchedulePickupRequest request) {
        ReturnRequest entity = getOrThrow(id);
        externalServices.assertDriverExists(request.driverId());
        externalServices.assertWarehouseActive(request.targetWarehouseId());

        entity.transitionTo(ReturnStatus.PICKUP_SCHEDULED);
        entity.setAssignedDriverId(request.driverId());
        if (request.targetWarehouseId() != null) {
            entity.setTargetWarehouseId(request.targetWarehouseId());
        }
        if (request.targetStorageBayId() != null) {
            entity.setTargetStorageBayId(request.targetStorageBayId());
        }

        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "PICKUP_SCHEDULED");
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO markReceivedAtWarehouse(UUID id) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(ReturnStatus.RECEIVED_AT_WAREHOUSE);
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_RECEIVED");
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO inspectReturn(UUID id, InspectReturnRequest request) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(ReturnStatus.INSPECTED);
        entity.setInspectedBy(request.inspectedBy());
        entity.setInspectedAt(LocalDateTime.now());
        entity.setDisposition(request.disposition());
        entity.setInspectionNotes(request.inspectionNotes());

        if (request.targetStorageBayId() != null) {
            entity.setTargetStorageBayId(request.targetStorageBayId());
        }
        if (request.refundStatus() != null) {
            entity.setRefundStatus(request.refundStatus());
        } else if (entity.getRefundStatus() == RefundStatus.PENDING) {
            entity.setRefundStatus(RefundStatus.APPROVED);
        }
        if (request.refundAmount() != null) {
            entity.setRefundAmount(request.refundAmount());
        }

        String eventType = "RETURN_INSPECTED";
        if (request.disposition() == ReturnDisposition.RESTOCK) {
            externalServices.restockPackage(
                    entity.getTargetStorageBayId(),
                    entity.getPackageId(),
                    entity.getPackageBarcode(),
                    entity.calculateTotalVolume()
            );
            entity.transitionTo(ReturnStatus.RESTOCKED);
            eventType = "RETURN_RESTOCKED";
        }

        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, eventType);
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO markRefunded(UUID id) {
        ReturnRequest entity = getOrThrow(id);
        if (entity.getRefundStatus() == RefundStatus.NOT_APPLICABLE) {
            throw new BusinessRuleException("Return " + entity.getRmaNumber() + " has refundStatus NOT_APPLICABLE");
        }
        entity.transitionTo(ReturnStatus.REFUNDED);
        entity.setRefundStatus(RefundStatus.REFUNDED);
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_REFUNDED");
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO updateStatus(UUID id, ReturnStatus nextStatus) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(nextStatus);
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "STATUS_" + nextStatus.name());
        return mapper.toDTO(saved);
    }

    @Override
    public ReturnRequestDTO cancelReturn(UUID id) {
        ReturnRequest entity = getOrThrow(id);
        entity.transitionTo(ReturnStatus.CANCELLED);
        ReturnRequest saved = returnRepo.save(entity);
        eventPublisher.publish(saved, "RETURN_CANCELLED");
        return mapper.toDTO(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ReturnStatisticsDTO getStatistics() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (ReturnStatus s : ReturnStatus.values()) {
            byStatus.put(s.name(), returnRepo.countByStatus(s));
        }
        Map<String, Long> byType = new LinkedHashMap<>();
        for (ReturnType t : ReturnType.values()) {
            byType.put(t.name(), returnRepo.countByReturnType(t));
        }
        Map<String, Long> byReason = new LinkedHashMap<>();
        for (ReturnReason r : ReturnReason.values()) {
            byReason.put(r.name(), returnRepo.countByReason(r));
        }
        return new ReturnStatisticsDTO(returnRepo.count(), byStatus, byType, byReason);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReturnEventLog> getAllEventLogs() {
        return eventLogRepo.findAllByOrderByCreatedAtDesc();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ReturnEventLog> getEventLogsForReturn(UUID returnId) {
        getOrThrow(returnId);
        return eventLogRepo.findByReturnIdOrderByCreatedAtDesc(returnId);
    }

    private ReturnRequest getOrThrow(UUID id) {
        return returnRepo.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("ReturnRequest", id));
    }

    private String generateUniqueRma() {
        String rma;
        do {
            rma = "RET-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (returnRepo.findByRmaNumber(rma).isPresent());
        return rma;
    }
}
