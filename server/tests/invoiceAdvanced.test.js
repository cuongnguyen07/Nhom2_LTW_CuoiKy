import { describe, it, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { IDS, signTestToken, wrapQuery, invokeExpressApp, buildSampleInvoiceB } from './testAppHelper.js';

const { default: app } = await import('../index.js');
const { default: User } = await import('../models/User.js');
const { default: BoardingHouse } = await import('../models/BoardingHouse.js');
const { default: Room } = await import('../models/Room.js');
const { default: Invoice } = await import('../models/Invoice.js');

const landlordToken = signTestToken(IDS.landlordId, 'landlord', 'chutro@nhatro.vn');
const tenantBToken = signTestToken(IDS.tenantBId, 'tenant', 'nguoithueB@nhatro.vn');

const mockAuthUsers = () => {
  mock.method(User, 'findById', (id) => {
    const idStr = String(id);
    if (idStr === IDS.landlordId) return wrapQuery({ _id: IDS.landlordId, role: 'landlord' });
    if (idStr === IDS.tenantBId) return wrapQuery({ _id: IDS.tenantBId, role: 'tenant' });
    return wrapQuery(null);
  });
};

describe('API Advanced Test - PDF, Email nhắc nợ & Aggregation 12 tháng (YC12)', () => {
  afterEach(() => {
    mock.restoreAll();
  });

  it('YC12: Người thuê B xuất PDF hóa đơn của chính mình thành công', async () => {
    mockAuthUsers();
    mock.method(Invoice, 'findById', () => wrapQuery(buildSampleInvoiceB()));

    const res = await invokeExpressApp(app, {
      url: `/api/invoices/${IDS.invoiceBId}/pdf`,
      headers: { Authorization: `Bearer ${tenantBToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers['content-type'], 'application/pdf');
    assert.equal(res.buffer.subarray(0, 5).toString('utf8'), '%PDF-');
  });

  it('YC12: Gửi email nhắc nợ hóa đơn chưa thu thành công', async () => {
    mockAuthUsers();
    mock.method(Invoice, 'findById', () => wrapQuery(buildSampleInvoiceB()));

    const res = await invokeExpressApp(app, {
      method: 'POST',
      url: `/api/invoices/${IDS.invoiceBId}/remind`,
      headers: { Authorization: `Bearer ${landlordToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json().data.to, 'nguoithueB@nhatro.vn');
  });

  it('YC12: Thống kê doanh thu 12 tháng Aggregation trả về đủ 12 tháng', async () => {
    mockAuthUsers();
    mock.method(BoardingHouse, 'find', () => wrapQuery([{ _id: IDS.houseId }]));
    mock.method(Room, 'find', () => wrapQuery([{ _id: IDS.roomAId }, { _id: IDS.roomBId }]));
    mock.method(Invoice, 'aggregate', async () => [
      { _id: 11, collectedRevenue: 3400000, unpaidDebt: 0, totalBilled: 3400000, invoiceCount: 1, paidCount: 1 },
    ]);

    const res = await invokeExpressApp(app, {
      url: '/api/invoices/stats/revenue?year=2026',
      headers: { Authorization: `Bearer ${landlordToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.json().data.monthly.length, 12);
    assert.equal(res.json().data.summary.totalCollected, 3400000);
  });
});
