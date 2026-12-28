package lockin.fleetflow.returns.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import lockin.fleetflow.returns.domain.RefundStatus;
import lockin.fleetflow.returns.domain.ReturnDisposition;

import java.math.BigDecimal;

public record InspectReturnRequest(
        @NotBlank(message = "inspectedBy is required") String inspectedBy,
        @NotNull(message = "disposition is required") ReturnDisposition disposition,
        RefundStatus refundStatus,
        @PositiveOrZero(message = "refundAmount must be >= 0") BigDecimal refundAmount,
        Long targetStorageBayId,
        String inspectionNotes
) {}
