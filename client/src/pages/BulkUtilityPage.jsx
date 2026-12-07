import React, { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  fetchUtilities,
  saveBulkUtilities,
  setMonthYear,
  updateReadingField,
} from '../store/utilitySlice.js';

export default function BulkUtilityPage() {
  const dispatch = useDispatch();
  const { month, year, rows, rowErrors, loading, saving, statusMessage } = useSelector(
    (state) => state.utilities
  );

  useEffect(() => {
    dispatch(fetchUtilities({ month, year }));
  }, [dispatch, month, year]);

  const handleInputChange = (roomId, field, value) => {
    dispatch(updateReadingField({ roomId, field, value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(saveBulkUtilities({ month, year, readings: rows }));
  };

  const hasClientErrors = Object.keys(rowErrors).length > 0;

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: 16, fontFamily: 'sans-serif' }}>
      <h2>Bảng Nhập Chỉ Số Điện Nước Hàng Loạt</h2>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <label>
          Tháng:{' '}
          <select
            value={month}
            onChange={(e) => dispatch(setMonthYear({ month: Number(e.target.value), year }))}
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                Tháng {m}
              </option>
            ))}
          </select>
        </label>

        <label>
          Năm:{' '}
          <input
            type="number"
            value={year}
            onChange={(e) => dispatch(setMonthYear({ month, year: Number(e.target.value) }))}
            style={{ width: 90 }}
          />
        </label>
      </div>

      {statusMessage && (
        <div
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            borderRadius: 6,
            backgroundColor: statusMessage.type === 'success' ? '#dcfce7' : '#fee2e2',
            color: statusMessage.type === 'success' ? '#166534' : '#991b1b',
            border: `1px solid ${statusMessage.type === 'success' ? '#86efac' : '#fca5a5'}`,
          }}
        >
          {statusMessage.text}
        </div>
      )}

      {loading ? (
        <p>Đang tải danh sách phòng đang thuê...</p>
      ) : (
        <form onSubmit={handleSubmit}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: 16,
              textAlign: 'left',
            }}
            border="1"
            cellPadding="10"
          >
            <thead style={{ backgroundColor: '#f3f4f6' }}>
              <tr>
                <th>Phòng</th>
                <th>Điện cũ (kWh)</th>
                <th>Điện mới (kWh)</th>
                <th>Tiêu thụ điện</th>
                <th>Nước cũ (m³)</th>
                <th>Nước mới (m³)</th>
                <th>Tiêu thụ nước</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center' }}>
                    Không có phòng nào đang thuê.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const err = rowErrors[row.roomId] || {};
                  const hasRowError = Boolean(err.newElectricity || err.newWater);

                  const elecUsed =
                    row.newElectricity !== '' && Number(row.newElectricity) >= row.oldElectricity
                      ? Number(row.newElectricity) - row.oldElectricity
                      : '-';

                  const waterUsed =
                    row.newWater !== '' && Number(row.newWater) >= row.oldWater
                      ? Number(row.newWater) - row.oldWater
                      : '-';

                  return (
                    <tr
                      key={row.roomId}
                      style={{ backgroundColor: hasRowError ? '#fef2f2' : 'transparent' }}
                    >
                      <td>
                        <strong>{row.roomName}</strong>
                      </td>
                      <td>{row.oldElectricity}</td>
                      <td>
                        <input
                          type="number"
                          value={row.newElectricity}
                          placeholder="Nhập số mới"
                          onChange={(e) =>
                            handleInputChange(row.roomId, 'newElectricity', e.target.value)
                          }
                          style={{
                            width: 110,
                            padding: 6,
                            border: err.newElectricity ? '2px solid #dc2626' : '1px solid #ccc',
                            borderRadius: 4,
                          }}
                        />
                        {err.newElectricity && (
                          <div style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>
                            {err.newElectricity}
                          </div>
                        )}
                      </td>
                      <td>{elecUsed}</td>
                      <td>{row.oldWater}</td>
                      <td>
                        <input
                          type="number"
                          value={row.newWater}
                          placeholder="Nhập số mới"
                          onChange={(e) =>
                            handleInputChange(row.roomId, 'newWater', e.target.value)
                          }
                          style={{
                            width: 110,
                            padding: 6,
                            border: err.newWater ? '2px solid #dc2626' : '1px solid #ccc',
                            borderRadius: 4,
                          }}
                        />
                        {err.newWater && (
                          <div style={{ color: '#dc2626', fontSize: 12, marginTop: 4 }}>
                            {err.newWater}
                          </div>
                        )}
                      </td>
                      <td>{waterUsed}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          <button
            type="submit"
            disabled={saving || hasClientErrors || rows.length === 0}
            style={{
              padding: '10px 20px',
              backgroundColor: hasClientErrors ? '#9ca3af' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              cursor: hasClientErrors ? 'not-allowed' : 'pointer',
              fontWeight: 'bold',
            }}
          >
            {saving ? 'Đang lưu...' : 'Lưu tất cả chỉ số'}
          </button>
        </form>
      )}
    </div>
  );
}