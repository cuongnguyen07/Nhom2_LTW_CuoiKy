import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertCircle,
  CheckCircle2,
  Droplets,
  LoaderCircle,
  Save,
  Zap,
} from 'lucide-react';
import {
  fetchUtilities,
  saveBulkUtilities,
  setMonthYear,
  updateReadingField,
} from '../store/utilitySlice.js';

const calculateTieredFee = (usage, tiers) => {
  if (!tiers?.length || !Number.isFinite(Number(usage)) || Number(usage) < 0) {
    return 0;
  }

  let remaining = Number(usage);
  let previousLimit = 0;
  let total = 0;

  tiers.forEach((tier, index) => {
    if (remaining <= 0) return;
    const limit = tier.limit === null || index === tiers.length - 1 ? null : Number(tier.limit);
    const capacity = limit === null ? remaining : limit - previousLimit;
    const quantity = Math.min(remaining, capacity);
    total += quantity * Number(tier.rate);
    remaining -= quantity;
    if (limit !== null) previousLimit = limit;
  });

  return total;
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(value);

export default function BulkUtilityPage() {
  const dispatch = useDispatch();
  const { month, year, rows, electricityTiers, rowErrors, loading, saving, statusMessage } = useSelector(
    (state) => state.utilities
  );
  const [yearInput, setYearInput] = useState(String(year));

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
  const enteredCount = useMemo(
    () =>
      rows.filter(
        (row) =>
          row.newElectricity !== '' &&
          row.newElectricity !== null &&
          row.newWater !== '' &&
          row.newWater !== null
      ).length,
    [rows]
  );

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-semibold text-blue-600">Quản lý nhà trọ</p>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Chỉ số điện – nước
            </h1>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Tháng
              <select
                value={month}
                onChange={(e) => dispatch(setMonthYear({ month: Number(e.target.value), year }))}
                className="h-10 min-w-28 rounded-lg border border-slate-300 bg-white px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
              Năm
              <input
                type="number"
                min="2000"
                max="2100"
                value={yearInput}
                onChange={(e) => {
                  const value = e.target.value;
                  setYearInput(value);
                  const nextYear = Number(value);
                  if (nextYear >= 2000 && nextYear <= 2100) {
                    dispatch(setMonthYear({ month, year: nextYear }));
                  }
                }}
                onBlur={() => {
                  const nextYear = Number(yearInput);
                  if (!Number.isInteger(nextYear) || nextYear < 2000 || nextYear > 2100) {
                    setYearInput(String(year));
                  }
                }}
                className="h-10 w-24 rounded-lg border border-slate-300 px-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>
        </header>

        {statusMessage && (
          <div
            role="alert"
            className={`mb-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
              statusMessage.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {electricityTiers.length > 0 && (
          <section className="mb-5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h2 className="mb-3 font-semibold text-slate-800">Biểu giá điện bậc thang</h2>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {electricityTiers.map((tier, index) => {
                const previousLimit =
                  index === 0 ? 0 : Number(electricityTiers[index - 1].limit);
                const limit = tier.limit === null ? null : Number(tier.limit);
                const range =
                  limit === null
                    ? `Trên ${previousLimit} kWh`
                    : index === 0
                      ? `0–${limit} kWh`
                      : `${previousLimit + 1}–${limit} kWh`;

                return (
                  <div key={tier.tier} className="rounded-lg bg-amber-50 px-3 py-2 text-sm">
                    <span className="font-medium text-slate-700">Bậc {tier.tier} ({range})</span>
                    <span className="ml-2 font-semibold text-amber-800">
                      {formatCurrency(tier.rate)}/kWh
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-slate-600">
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Đang tải danh sách phòng đang thuê...
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] border-collapse text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-5 py-4">Phòng</th>
                      <th className="px-4 py-4">Điện cũ</th>
                      <th className="px-4 py-4">
                        <span className="flex items-center gap-1.5">
                          <Zap className="h-4 w-4 text-amber-500" /> Điện mới
                        </span>
                      </th>
                      <th className="px-4 py-4">Tiêu thụ điện</th>
                      <th className="px-4 py-4">Tiền điện dự kiến</th>
                      <th className="px-4 py-4">Nước cũ</th>
                      <th className="px-4 py-4">
                        <span className="flex items-center gap-1.5">
                          <Droplets className="h-4 w-4 text-blue-500" /> Nước mới
                        </span>
                      </th>
                      <th className="px-4 py-4">Tiêu thụ nước</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="px-5 py-16 text-center text-slate-500">
                          Không có phòng nào đang thuê.
                        </td>
                      </tr>
                    ) : (
                      rows.map((row) => {
                        const err = rowErrors[row.roomId] || {};
                        const hasRowError = Boolean(err.newElectricity || err.newWater);
                        const elecUsed =
                          row.newElectricity !== '' &&
                          Number(row.newElectricity) >= Number(row.oldElectricity)
                            ? Number(row.newElectricity) - Number(row.oldElectricity)
                            : '-';
                        const waterUsed =
                          row.newWater !== '' &&
                          Number(row.newWater) >= Number(row.oldWater)
                            ? Number(row.newWater) - Number(row.oldWater)
                            : '-';

                        return (
                          <tr
                            key={row.roomId}
                            className={hasRowError ? 'bg-red-50/60' : 'hover:bg-slate-50/60'}
                          >
                            <td className="px-5 py-4">
                              <span className="font-semibold text-slate-800">{row.roomName}</span>
                              {row.isSaved && (
                                <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                                  Đã lưu
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-slate-600">
                              {row.oldElectricity} <span className="text-xs">kWh</span>
                            </td>
                            <td className="px-4 py-4">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                disabled={saving}
                                value={row.newElectricity}
                                placeholder="Nhập số"
                                onChange={(e) =>
                                  handleInputChange(row.roomId, 'newElectricity', e.target.value)
                                }
                                className={`h-10 w-28 rounded-lg border px-3 outline-none focus:ring-2 ${
                                  err.newElectricity
                                    ? 'border-red-500 focus:ring-red-100'
                                    : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
                                }`}
                              />
                              {err.newElectricity && (
                                <p className="mt-1 max-w-32 text-xs text-red-600">
                                  {err.newElectricity}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4 font-medium text-amber-700">
                              {elecUsed === '-' ? '-' : `${elecUsed} kWh`}
                            </td>
                            <td className="px-4 py-4 font-medium text-amber-800">
                              {elecUsed === '-'
                                ? '-'
                                : formatCurrency(calculateTieredFee(elecUsed, electricityTiers))}
                            </td>
                            <td className="px-4 py-4 text-slate-600">
                              {row.oldWater} <span className="text-xs">m³</span>
                            </td>
                            <td className="px-4 py-4">
                              <input
                                type="number"
                                min="0"
                                step="0.1"
                                disabled={saving}
                                value={row.newWater}
                                placeholder="Nhập số"
                                onChange={(e) =>
                                  handleInputChange(row.roomId, 'newWater', e.target.value)
                                }
                                className={`h-10 w-28 rounded-lg border px-3 outline-none focus:ring-2 ${
                                  err.newWater
                                    ? 'border-red-500 focus:ring-red-100'
                                    : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100'
                                }`}
                              />
                              {err.newWater && (
                                <p className="mt-1 max-w-32 text-xs text-red-600">
                                  {err.newWater}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4 font-medium text-blue-700">
                              {waterUsed === '-' ? '-' : `${waterUsed} m³`}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <footer className="flex flex-col items-start justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center">
                <p className="text-sm text-slate-500">
                  Đã nhập đủ: <strong className="text-slate-800">{enteredCount}/{rows.length}</strong> phòng
                </p>
                <button
                  type="submit"
                  disabled={saving || hasClientErrors || enteredCount === 0}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {saving ? (
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                  ) : (
                    <Save className="h-5 w-5" />
                  )}
                  {saving ? 'Đang lưu...' : 'Lưu tất cả chỉ số'}
                </button>
              </footer>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}