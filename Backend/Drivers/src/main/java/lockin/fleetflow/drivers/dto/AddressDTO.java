package lockin.fleetflow.drivers.dto;

public record AddressDTO(
        String street,
        String city,
        String postalCode,
        Double latitude,
        Double longitude
) {}

