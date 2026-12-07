package lockin.fleetflow.storage.dto;

import lockin.fleetflow.storage.domain.StorageAllocation;
import lockin.fleetflow.storage.domain.StorageBay;
import lockin.fleetflow.storage.domain.Warehouse;
import lockin.fleetflow.storage.domain.WarehouseAuditLog;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(componentModel = "spring", unmappedTargetPolicy = ReportingPolicy.IGNORE)
public interface IMapper {

    @Mapping(target = "occupiedCapacity", expression = "java(warehouse.getOccupiedCapacity())")
    @Mapping(target = "availableCapacity", expression = "java(warehouse.getAvailableCapacity())")
    @Mapping(target = "bayCount", expression = "java(warehouse.getStorageBays() != null ? warehouse.getStorageBays().size() : 0)")
    WarehouseDTO toDTO(Warehouse warehouse);

    Warehouse toEntity(WarehouseDTO warehouseDTO);
    List<WarehouseDTO> warehousesToDTOList(List<Warehouse> list);

    @Mapping(source = "warehouse.id", target = "warehouseId")
    @Mapping(source = "warehouse.name", target = "warehouseName")
    @Mapping(target = "availableCapacity", expression = "java(storageBay.getAvailableCapacity())")
    StorageBayDTO toDTO(StorageBay storageBay);

    StorageBay toEntity(StorageBayDTO storageBayDTO);
    List<StorageBayDTO> baysToDTOList(List<StorageBay> list);

    @Mapping(source = "storageBay.id", target = "storageBayId")
    @Mapping(source = "storageBay.bayCode", target = "bayCode")
    @Mapping(source = "storageBay.warehouse.id", target = "warehouseId")
    @Mapping(source = "storageBay.warehouse.name", target = "warehouseName")
    @Mapping(target = "active", expression = "java(allocation.getReleasedAt() == null)")
    StorageAllocationDTO toDTO(StorageAllocation allocation);

    StorageAllocation toEntity(StorageAllocationDTO allocationDTO);
    List<StorageAllocationDTO> allocationsToDTOList(List<StorageAllocation> list);

    AuditLogDTO toDTO(WarehouseAuditLog auditLog);
    List<AuditLogDTO> auditLogsToDTOList(List<WarehouseAuditLog> list);
}
