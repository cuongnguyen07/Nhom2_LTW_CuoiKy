import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateUtilityReading } from '../services/utilityValidator.js';
import { calculateInvoiceAmounts } from '../services/invoiceCalculator.js';

describe('Unit Test - Tính hóa đơn & Validate điện nước (YC10)', () => {
  it('Tính chính xác tiền phòng + tiền điện bậc thang + tiền nước + phí dịch vụ', () => {
    const result = calculateInvoiceAmounts({
      roomFee: 3000000,
      oldElectricity: 100,
      newElectricity: 180,
      oldWater: 10,
      newWater: 15,
      waterPrice: 20000,
      serviceFee: 100000,
    });
    assert.equal(result.electricityUsage, 80);
    // 50 * 1678 + 30 * 1734 = 83900 + 52020 = 135920
    assert.equal(result.electricityFee, 135920);
    assert.deepEqual(result.electricityBreakdown, [
      { tier: 1, quantity: 50, rate: 1678, amount: 83900 },
      { tier: 2, quantity: 30, rate: 1734, amount: 52020 },
    ]);
    assert.equal(result.waterUsage, 5);
    assert.equal(result.waterFee, 100000);
    assert.equal(result.totalAmount, 3335920);
  });

  it('Từ chối với mã 400 nếu chỉ số điện mới < chỉ số điện cũ', () => {
    assert.throws(
      () =>
        validateUtilityReading({
          oldElectricity: 200,
          newElectricity: 150,
          oldWater: 10,
          newWater: 12,
        }),
      (err) => err.statusCode === 400
    );
  });
});
