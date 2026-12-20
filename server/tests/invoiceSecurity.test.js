import { describe, it, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { IDS, signTestToken, wrapQuery, invokeExpressApp, buildSampleInvoiceB } from './testAppHelper.js';

const { default: app } = await import('../index.js');
const { default: User } = await import('../models/User.js');
const { default: BoardingHouse } = await import('../models/BoardingHouse.js');
const { default: Room } = await import('../models/Room.js');
const { default: Contract } = await import('../models/Contract.js');
const { default: UtilityReading } = await import('../models/UtilityReading.js');
const { default: Invoice } = await import('../models/Invoice.js');

const landlordToken = signTestToken(IDS.landlordId, 'landlord', 'chutro@nhatro.vn');
const tenantAToken = signTestToken(IDS.tenantAId, 'tenant', 'nguoithueA@nhatro.vn');

const mockAuthUsers = () => {
  mock.method(User, 'findById', (id) => {
    const idStr = String(id);
    if (idStr === IDS.landlordId) return wrapQuery({ _id: IDS.landlordId, role: 'landlord' });
    if (idStr === IDS.tenantAId) return wrapQuery({ _id: IDS.tenantAId, role: 'tenant' });
    return wrapQuery(null);
  });
};

describe('API Security & Validation Test (YC9, YC10, YC11)', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('YC9: Trả 401 khi không có token JWT', async () => {
    const res = await invokeExpressApp(app, { url: '/api/invoices' });
    assert.equal(res.status, 401);
    assert.equal(res.json().success, false);
  });

  it('YC9: Trả 403 khi Người thuê gọi API phát hành hóa đơn của Chủ trọ', async () => {
    mockAuthUsers();
    const res = await invokeExpressApp(app, {
      method: 'POST',
      url: '/api/invoices',
      headers: { Authorization: `Bearer ${tenantAToken}` },
      body: { roomId: IDS.roomAId, month: 12, year: 2026 },
    });
    assert.equal(res.status, 403);
  });

  it('YC11: Người thuê A xem hóa đơn phòng B bị chặn 403 Forbidden', async () => {
    mockAuthUsers();
    mock.method(Invoice, 'findById', () => wrapQuery(buildSampleInvoiceB()));

    const res = await invokeExpressApp(app, {
      url: `/api/invoices/${IDS.invoiceBId}`,
      headers: { Authorization: `Bearer ${tenantAToken}` },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json().success, false);
  });

  it('YC10: Chặn tạo trùng hóa đơn cùng phòng trong cùng tháng (409)', async () => {
    mockAuthUsers();
    mock.method(Room, 'findById', () =>
      wrapQuery({
        _id: IDS.roomAId,
        roomNumber: 'P101',
        price: 3000000,
        electricityPrice: 3500,
        waterPrice: 20000,
        serviceFee: 100000,
        boardingHouseId: { _id: IDS.houseId, landlordId: IDS.landlordId },
      })
    );
    mock.method(Contract, 'findOne', async () => ({
      _id: IDS.contractAId,
      roomId: IDS.roomAId,
      tenantId: IDS.tenantAId,
      rentPrice: 3000000,
      status: 'active',
    }));
    mock.method(Invoice, 'findOne', async () => ({ _id: IDS.invoiceAId }));

    const res = await invokeExpressApp(app, {
      method: 'POST',
      url: '/api/invoices',
      headers: { Authorization: `Bearer ${landlordToken}` },
      body: { roomId: IDS.roomAId, month: 12, year: 2026 },
    });
    assert.equal(res.status, 409);
  });

  it('YC10: Server tự tính tổng tiền và bỏ qua totalAmount giả mạo từ client (201)', async () => {
    mockAuthUsers();
    mock.method(Room, 'findById', () =>
      wrapQuery({
        _id: IDS.roomAId,
        roomNumber: 'P101',
        price: 3000000,
        electricityPrice: 3500,
        waterPrice: 20000,
        serviceFee: 100000,
        boardingHouseId: { _id: IDS.houseId, landlordId: IDS.landlordId },
      })
    );
    mock.method(Contract, 'findOne', async () => ({
      _id: IDS.contractAId,
      roomId: IDS.roomAId,
      tenantId: IDS.tenantAId,
      rentPrice: 3000000,
      status: 'active',
    }));
    mock.method(Invoice, 'findOne', async () => null);
    mock.method(UtilityReading, 'findOne', async () => ({
      _id: IDS.readingAId,
      oldElectricity: 100,
      newElectricity: 150,
      oldWater: 10,
      newWater: 12,
    }));

    let captured = null;
    mock.method(Invoice, 'create', async (payload) => {
      captured = payload;
      return { _id: IDS.invoiceAId, ...payload };
    });
    mock.method(Invoice, 'findById', () => wrapQuery({ _id: IDS.invoiceAId, ...captured }));

    const res = await invokeExpressApp(app, {
      method: 'POST',
      url: '/api/invoices',
      headers: { Authorization: `Bearer ${landlordToken}` },
      body: { roomId: IDS.roomAId, month: 12, year: 2026, totalAmount: 999 },
    });

    assert.equal(res.status, 201);
    // 3000000 (room) + 50 * 1678 (83900 tiered electricity) + 2 * 20000 (40000 water) + 100000 (service)
    assert.equal(captured.totalAmount, 3223900);
  });

  it('YC11: Chủ trọ lọc ?roomId= thuộc dãy trọ khác bị chặn 403 Forbidden', async () => {
    mockAuthUsers();
    mock.method(BoardingHouse, 'find', () => wrapQuery([{ _id: IDS.houseId }]));
    mock.method(Room, 'find', () => wrapQuery([{ _id: IDS.roomAId }]));

    const res = await invokeExpressApp(app, {
      url: `/api/invoices?roomId=${IDS.roomBId}`,
      headers: { Authorization: `Bearer ${landlordToken}` },
    });
    assert.equal(res.status, 403);
    assert.equal(res.json().success, false);
  });
});
