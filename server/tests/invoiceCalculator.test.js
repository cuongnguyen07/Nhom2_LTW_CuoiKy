import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateUtilityReading } from '../services/utilityValidator.js';
import { calculateInvoiceAmounts } from '../services/invoiceCalculator.js';

describe('Unit Test - Tính hóa đơn & Validate điện nước (YC10)', () => {
  it('Tính chính xác tiền phòng + tiền điện + tiền nước + phí dịch vụ', () => {
    const result = calculateInvoiceAmounts({
      roomFee: 3000000,
      oldElectricity: 100,
      newElectricity: 180,
      electricityPrice: 3500,
      oldWater: 10,
      newWater: 15,
      waterPrice: 20000,
      serviceFee: 100000,
    });
    assert.equal(result.electricityUsage, 80);
    assert.equal(result.electricityFee, 280000);
    assert.equal(result.waterUsage, 5);
    assert.equal(result.waterFee, 100000);
    assert.equal(result.totalAmount, 3480000);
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
