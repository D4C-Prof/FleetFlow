package lockin.fleetflow.drivers.dto;

public record PackageDTO(
        Long id,
        String barcode,
        Double weight,
        Double length,
        Double width,
        Double height,
        PackageStatus status
) {}

