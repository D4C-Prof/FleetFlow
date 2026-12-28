package lockin.fleetflow.returns.client.dto;

import java.math.BigDecimal;

public record AllocatePackageDTO(
        Long storageBayId,
        Long idPackage,
        String packageBarcode,
        BigDecimal occupiedVolume,
        Long performedBy
) {}
