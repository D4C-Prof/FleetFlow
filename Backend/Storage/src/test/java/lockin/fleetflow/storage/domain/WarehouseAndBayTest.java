package lockin.fleetflow.storage.domain;

import lockin.fleetflow.storage.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.*;

class WarehouseAndBayTest {

    @Test
    void bayTransitionsThroughAvailableOccupiedFullAndBack() {
        Warehouse warehouse = new Warehouse();
        warehouse.setId(1L);
        warehouse.setName("Central Hub");
        warehouse.setAddress("12 Logistics Rd");
        warehouse.setCity("Tunis");
        warehouse.setCapacity(new BigDecimal("100.00"));
        warehouse.setStatus(WarehouseStatus.Active);

        StorageBay bay = new StorageBay();
        bay.setId(10L);
        bay.setBayCode("BAY-A1");
        bay.setCapacity(new BigDecimal("50.00"));
        bay.setOccupiedCapacity(BigDecimal.ZERO);
        bay.setStatus(BayStatus.Available);
        bay.setWarehouse(warehouse);
        warehouse.getStorageBays().add(bay);

        assertTrue(bay.checkAvailability());
        assertTrue(bay.checkAvailability(new BigDecimal("20.00")));
        assertTrue(bay.allocate(new BigDecimal("20.00")));
        assertEquals(BayStatus.Occupied, bay.getStatus());
        assertEquals(new BigDecimal("30.00"), bay.getAvailableCapacity());

        assertTrue(bay.allocate(new BigDecimal("30.00")));
        assertEquals(BayStatus.Full, bay.getStatus());
        assertEquals(BigDecimal.ZERO.setScale(2), bay.getAvailableCapacity());
        assertFalse(bay.checkAvailability());
        assertFalse(bay.allocate(new BigDecimal("1.00")));

        bay.release(new BigDecimal("20.00"));
        assertEquals(BayStatus.Occupied, bay.getStatus());
        assertEquals(new BigDecimal("20.00"), bay.getAvailableCapacity());

        bay.release(new BigDecimal("30.00"));
        assertEquals(BayStatus.Available, bay.getStatus());
        assertEquals(new BigDecimal("50.00"), bay.getAvailableCapacity());
    }

    @Test
    void unavailableBayRejectsAllocationAndReleaseValidatesPositive() {
        StorageBay bay = new StorageBay();
        bay.setBayCode("BAY-X");
        bay.setCapacity(new BigDecimal("40.00"));
        bay.setOccupiedCapacity(BigDecimal.ZERO);
        bay.setStatus(BayStatus.Unavailable);

        assertFalse(bay.checkAvailability());
        assertFalse(bay.allocate(new BigDecimal("10.00")));
        assertThrows(BusinessRuleException.class, () -> bay.release(BigDecimal.ZERO));
    }

    @Test
    void warehouseRefreshesStatusAutomaticallyBasedOnBaysAndCapacity() {
        Warehouse warehouse = new Warehouse();
        warehouse.setCapacity(new BigDecimal("50.00"));
        warehouse.setStatus(WarehouseStatus.Active);

        StorageBay bay = new StorageBay();
        bay.setBayCode("BAY-01");
        bay.setCapacity(new BigDecimal("50.00"));
        bay.setOccupiedCapacity(BigDecimal.ZERO);
        bay.setStatus(BayStatus.Available);
        bay.setWarehouse(warehouse);
        warehouse.getStorageBays().add(bay);

        bay.allocate(new BigDecimal("50.00"));
        warehouse.refreshStatus();
        assertEquals(WarehouseStatus.Full, warehouse.getStatus());
        assertEquals(BigDecimal.ZERO.setScale(2), warehouse.getAvailableCapacity());

        bay.release(new BigDecimal("10.00"));
        warehouse.refreshStatus();
        assertEquals(WarehouseStatus.Active, warehouse.getStatus());
        assertEquals(new BigDecimal("10.00"), warehouse.getAvailableCapacity());
    }
}
