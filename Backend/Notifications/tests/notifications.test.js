const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { NotificationStore } = require('../src/store/notificationStore');
const { SseBroker } = require('../src/realtime/sseBroker');
const { NotificationService } = require('../src/services/notificationService');
const { mapDomainEvent } = require('../src/messaging/eventMappers');
const { createApp } = require('../src/app');

function makeTempFile() {
  return path.join(os.tmpdir(), `fleetflow-notif-test-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
}

test('mapDomainEvent maps Users, Deliveries, and Returns events accurately', () => {
  const userNotif = mapDomainEvent('user.created', {
    userId: 'u-12345678-abcd',
    firstName: 'Ahmed',
    email: 'ahmed@fleetflow.local',
    role: 'DRIVER'
  });
  assert.equal(userNotif.sourceService, 'Users');
  assert.equal(userNotif.type, 'USER_CREATED');
  assert.deepEqual(userNotif.recipientRoles, ['ADMIN']);

  const incidentNotif = mapDomainEvent('incident.reported', {
    deliveryId: 'd-11223344',
    orderId: 42,
    type: 'DELAYED',
    reportedBy: 'driver-1'
  });
  assert.equal(incidentNotif.sourceService, 'Deliveries');
  assert.equal(incidentNotif.severity, 'CRITICAL');
  assert.equal(incidentNotif.recipientId, 'driver-1');

  const returnNotif = mapDomainEvent('return.created', {
    returnId: 'r-999',
    rmaNumber: 'RMA-2026-001',
    eventType: 'return.created',
    status: 'REQUESTED',
    orderId: 10
  });
  assert.equal(returnNotif.sourceService, 'Returns');
  assert.equal(returnNotif.type, 'RETURN_EVENT');
  assert.ok(returnNotif.recipientRoles.includes('WAREHOUSE_MANAGER'));
});

test('REST API supports create, filter, unread count, mark-read, broadcast, and delete', async () => {
  const dataFile = makeTempFile();
  const store = new NotificationStore({ dataFile, maxNotifications: 100 });
  const sseBroker = new SseBroker();
  const notificationService = new NotificationService(store, sseBroker);
  const app = createApp({ notificationService, sseBroker, rabbitConsumer: null });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/notifications`;

  try {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.status, 'UP');

    const createRes = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Stop delayed',
        message: 'Order #77 is delayed in transit.',
        severity: 'WARNING',
        sourceService: 'Deliveries',
        recipientRoles: ['LOGISTICS_MANAGER']
      })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.read, false);

    const lmList = await (await fetch(`${baseUrl}?role=LOGISTICS_MANAGER`)).json();
    assert.equal(lmList.total, 1);
    assert.equal(lmList.unreadCount, 1);

    const driverList = await (await fetch(`${baseUrl}?role=DRIVER`)).json();
    assert.equal(driverList.total, 0);

    const bcRes = await fetch(`${baseUrl}/broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Scheduled maintenance',
        message: 'Platform restarts tonight at 23:00.',
        severity: 'INFO'
      })
    });
    assert.equal(bcRes.status, 201);

    const unreadDriver = await (await fetch(`${baseUrl}/unread-count?role=DRIVER`)).json();
    assert.equal(unreadDriver.count, 1);

    const readRes = await fetch(`${baseUrl}/${created.id}/read`, { method: 'PATCH' });
    assert.equal(readRes.status, 200);
    const readItem = await readRes.json();
    assert.equal(readItem.read, true);

    const readAllRes = await fetch(`${baseUrl}/read-all?role=DRIVER`, { method: 'PATCH' });
    assert.equal(readAllRes.status, 200);

    const delRes = await fetch(`${baseUrl}/${created.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 204);

    const afterDel = await fetch(`${baseUrl}/${created.id}`);
    assert.equal(afterDel.status, 404);
  } finally {
    sseBroker.close();
    await new Promise((resolve) => server.close(resolve));
    if (fs.existsSync(dataFile)) fs.unlinkSync(dataFile);
  }
});

