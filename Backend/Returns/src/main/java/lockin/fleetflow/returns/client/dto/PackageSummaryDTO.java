package lockin.fleetflow.returns.client.dto;

public record PackageSummaryDTO(
        Long id,
        String barcode,
        Double weight,
        Double length,
        Double width,
        Double height,
        String status
) {}
