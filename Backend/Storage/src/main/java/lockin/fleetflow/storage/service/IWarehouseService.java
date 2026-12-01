package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.WarehouseStatus;
import lockin.fleetflow.storage.dto.CapacityCheckDTO;
import lockin.fleetflow.storage.dto.WarehouseDTO;

import java.util.List;

public interface IWarehouseService {
    WarehouseDTO createWarehouse(WarehouseDTO warehouseDTO);

    WarehouseDTO findById(Long id);

    List<WarehouseDTO> findAll();

    List<WarehouseDTO> findByCity(String city);

    List<WarehouseDTO> findByStatus(WarehouseStatus status);

    WarehouseDTO updateWarehouse(Long id, WarehouseDTO warehouseDTO);

    void deleteById(Long id);

    CapacityCheckDTO checkCapacity(Long warehouseId);

    List<CapacityCheckDTO> checkAllCapacities();
}
