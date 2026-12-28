package lockin.fleetflow.returns.dto;

import lockin.fleetflow.returns.domain.ReturnItem;
import lockin.fleetflow.returns.domain.ReturnRequest;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class ReturnMapper {

    public ReturnRequestDTO toDTO(ReturnRequest r) {
        List<ReturnItemDTO> items = r.getItems().stream()
                .map(this::toItemDTO)
                .toList();
        return new ReturnRequestDTO(
                r.getId(),
                r.getRmaNumber(),
                r.getOrderId(),
                r.getPackageId(),
                r.getPackageBarcode(),
                r.getCustomerId(),
                r.getDeliveryId(),
                r.getAssignedDriverId(),
                r.getTargetWarehouseId(),
                r.getTargetStorageBayId(),
                r.getReturnType(),
                r.getReason(),
                r.getDescription(),
                r.getStatus(),
                r.getDisposition(),
                r.getRefundStatus(),
                r.getRefundAmount(),
                r.getInspectionNotes(),
                r.getInspectedBy(),
                r.getInspectedAt(),
                r.getRequestedAt(),
                r.getReceivedAt(),
                r.getUpdatedAt(),
                items
        );
    }

    public ReturnItemDTO toItemDTO(ReturnItem i) {
        return new ReturnItemDTO(
                i.getId(),
                i.getProductSku(),
                i.getProductName(),
                i.getQuantity(),
                i.getUnitPrice(),
                i.getOccupiedVolume(),
                i.getItemCondition(),
                i.getProblemDetails()
        );
    }

    public List<ReturnRequestDTO> toDTOList(List<ReturnRequest> list) {
        return list.stream().map(this::toDTO).toList();
    }
}
