package lockin.fleetflow.storage.service;

import lockin.fleetflow.storage.domain.BayStatus;
import lockin.fleetflow.storage.dto.StorageBayDTO;

import java.util.List;

public interface IStorageBayService {
    StorageBayDTO create(StorageBayDTO bayDTO);

    StorageBayDTO findById(Long id);

    List<StorageBayDTO> findAll();

    List<StorageBayDTO> findByWarehouseId(Long warehouseId);

    List<StorageBayDTO> findAvailableBays(Long warehouseId);

    StorageBayDTO update(Long id, StorageBayDTO bayDTO);

    StorageBayDTO updateStatus(Long id, BayStatus status, Long performedBy);

    void deleteById(Long id);
}
