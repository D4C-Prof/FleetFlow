package lockin.fleetflow.drivers.dto;

public record DeliveryStatisticsDTO(
        int completedDeliveries,
        int delayedDeliveries,
        int incidentsCount
) {}

