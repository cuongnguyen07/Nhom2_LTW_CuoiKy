import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'integration_test_secret_1234567890';

const { default: app } = await import('../index.js');

let mongo;
let server;
let baseUrl;
let landlord1Token = '';
let landlord2Token = '';
let tenant1Token = '';
let tenant2Token = '';
let tenant1Id = '';
let house1Id = '';
let room1Id = '';
let contract1Id = '';
let repair1Id = '';

const api = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
};

describe('Full Integration Test - All Modules', () => {
  before(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri('integration_test'));
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
  }, { timeout: 60000 });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongo) await mongo.stop();
  });

  it('1. Health check & Auth register/login', async () => {
    const health = await api('/health');
    assert.equal(health.status, 200);

    const regL1 = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Chủ trọ 1',
        email: 'l1@test.local',
        password: 'Password123!',
        phone: '0901111111',
        role: 'landlord',
      }),
    });
    assert.equal(regL1.status, 201);
    landlord1Token = regL1.data.token;

    const regL2 = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Chủ trọ 2',
        email: 'l2@test.local',
        password: 'Password123!',
        phone: '0902222222',
        role: 'landlord',
      }),
    });
    assert.equal(regL2.status, 201);
    landlord2Token = regL2.data.token;

    const regT1 = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Người thuê 1',
        email: 't1@test.local',
        password: 'Password123!',
        phone: '0903333333',
        role: 'tenant',
      }),
    });
    assert.equal(regT1.status, 201);
    tenant1Token = regT1.data.token;
    tenant1Id = regT1.data.user._id;

    const regT2 = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Người thuê 2',
        email: 't2@test.local',
        password: 'Password123!',
        phone: '0904444444',
        role: 'tenant',
      }),
    });
    assert.equal(regT2.status, 201);
    tenant2Token = regT2.data.token;
  });

  it('2. Houses, Rooms & Contacts RBAC + validation', async () => {
    const noAuth = await api('/houses', { method: 'POST', body: JSON.stringify({ name: 'X', address: 'Y' }) });
    assert.equal(noAuth.status, 401);

    const tenantForbidden = await api('/houses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tenant1Token}` },
      body: JSON.stringify({ name: 'X', address: 'Y' }),
    });
    assert.equal(tenantForbidden.status, 403);

    const h1 = await api('/houses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({ name: 'Dãy trọ 1', address: 'Hà Nội' }),
    });
    assert.equal(h1.status, 201);
    house1Id = h1.data._id;

    const r1 = await api('/rooms', {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({ boardingHouseId: house1Id, roomNumber: '101', price: 3000000, area: 22 }),
    });
    assert.equal(r1.status, 201);
    room1Id = r1.data._id;

    const otherUpdate = await api(`/rooms/${room1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${landlord2Token}` },
      body: JSON.stringify({ price: 9999999 }),
    });
    assert.equal(otherUpdate.status, 403);

    const badRoomId = await api('/rooms/invalid-id');
    assert.equal(badRoomId.status, 400);

    const badContact = await api('/contacts', {
      method: 'POST',
      body: JSON.stringify({ fullName: 'Khách', phone: '0905555555' }),
    });
    assert.equal(badContact.status, 400);

    const okContact = await api('/contacts', {
      method: 'POST',
      body: JSON.stringify({ roomId: room1Id, fullName: 'Khách', phone: '0905555555', message: 'Xem phòng' }),
    });
    assert.equal(okContact.status, 201);
  });

  it('3. Contracts, Utilities, Invoices & IDOR isolation', async () => {
    const cRes = await api('/contracts', {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({
        roomId: room1Id,
        tenantId: tenant1Id,
        startDate: '2026-01-01',
        endDate: '2027-01-01',
        deposit: 3000000,
      }),
    });
    assert.equal(cRes.status, 201);
    contract1Id = cRes.data.data._id;
    assert.ok(contract1Id);

    const utilNoAuth = await api('/utilities?month=12&year=2026');
    assert.equal(utilNoAuth.status, 401);

    const utilTenant = await api('/utilities?month=12&year=2026', {
      headers: { Authorization: `Bearer ${tenant1Token}` },
    });
    assert.equal(utilTenant.status, 403);

    const utilL2 = await api('/utilities?month=12&year=2026', {
      headers: { Authorization: `Bearer ${landlord2Token}` },
    });
    assert.equal(utilL2.status, 200);
    assert.equal(utilL2.data.items.length, 0);

    const utilL1 = await api('/utilities?month=12&year=2026', {
      headers: { Authorization: `Bearer ${landlord1Token}` },
    });
    assert.equal(utilL1.status, 200);
    assert.equal(utilL1.data.items.length, 1);

    const saveUtil = await api('/utilities/bulk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({
        month: 12,
        year: 2026,
        readings: [{ roomId: room1Id, newElectricity: 100, newWater: 10 }],
      }),
    });
    assert.equal(saveUtil.status, 200);

    const invRes = await api('/invoices', {
      method: 'POST',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({ roomId: room1Id, month: 12, year: 2026 }),
    });
    assert.equal(invRes.status, 201);

    const payRes = await api(`/invoices/${invRes.data.data._id}/pay`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${landlord1Token}` },
    });
    assert.equal(payRes.status, 200);

    // Landlord 2 filtering by room1Id must NOT see Landlord 1's invoice
    const idorList = await api(`/invoices?roomId=${room1Id}`, {
      headers: { Authorization: `Bearer ${landlord2Token}` },
    });
    assert.equal(idorList.status, 200);
    assert.equal(idorList.data.data.items.length, 0);
  });

  it('4. Maintenance Requests & Landlord Dashboard', async () => {
    const otherTenantRepair = await api('/maintenance-requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tenant2Token}` },
      body: JSON.stringify({
        roomId: room1Id,
        title: 'Hỏng đèn phòng',
        description: 'Đèn không sáng khi bật công tắc.',
      }),
    });
    assert.equal(otherTenantRepair.status, 403);

    const createRepair = await api('/maintenance-requests', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tenant1Token}` },
      body: JSON.stringify({
        roomId: room1Id,
        title: 'Hỏng vòi nước',
        description: 'Vòi nước bồn rửa bị rò rỉ nước.',
      }),
    });
    assert.equal(createRepair.status, 201);
    repair1Id = createRepair.data.data._id;

    const dashL1 = await api('/dashboard?year=2026', {
      headers: { Authorization: `Bearer ${landlord1Token}` },
    });
    assert.equal(dashL1.status, 200);
    assert.equal(dashL1.data.data.totalRooms, 1);
    assert.equal(dashL1.data.data.occupiedRooms, 1);
    assert.equal(dashL1.data.data.pendingRepairs, 1);
    assert.ok(dashL1.data.data.collectedRevenue > 0);

    const statusUpdate = await api(`/maintenance-requests/${repair1Id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${landlord1Token}` },
      body: JSON.stringify({ status: 'Đang xử lý' }),
    });
    assert.equal(statusUpdate.status, 200);
  });
});
