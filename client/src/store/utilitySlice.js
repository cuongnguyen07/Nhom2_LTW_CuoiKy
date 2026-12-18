import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const API_URL = `${API_BASE_URL}/api/utilities`;

export const fetchUtilities = createAsyncThunk(
  'utilities/fetchUtilities',
  async ({ month, year }, { rejectWithValue }) => {
    try {
      const res = await axios.get(`${API_URL}?month=${month}&year=${year}`);
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Không thể tải dữ liệu');
    }
  }
);

export const saveBulkUtilities = createAsyncThunk(
  'utilities/saveBulkUtilities',
  async ({ month, year, readings }, { rejectWithValue }) => {
    try {
      const res = await axios.post(`${API_URL}/bulk`, { month, year, readings });
      return res.data;
    } catch (err) {
      return rejectWithValue(err.response?.data || { message: 'Lỗi khi lưu dữ liệu' });
    }
  }
);

const validateRow = (row) => {
  const errors = {};
  const hasElectricity =
    row.newElectricity !== '' &&
    row.newElectricity !== null &&
    row.newElectricity !== undefined;
  const hasWater =
    row.newWater !== '' &&
    row.newWater !== null &&
    row.newWater !== undefined;

  if (hasElectricity || hasWater) {
    if (!hasElectricity) errors.newElectricity = 'Vui lòng nhập số điện mới';
    if (!hasWater) errors.newWater = 'Vui lòng nhập số nước mới';
  }

  if (hasElectricity) {
    const value = Number(row.newElectricity);
    if (!Number.isFinite(value) || value < 0 || !Number.isInteger(value)) {
      errors.newElectricity = 'Số điện mới phải là số nguyên không âm';
    } else if (value < Number(row.oldElectricity)) {
      errors.newElectricity = `Điện mới phải >= ${row.oldElectricity}`;
    }
  }

  if (hasWater) {
    const value = Number(row.newWater);
    if (!Number.isFinite(value) || value < 0) {
      errors.newWater = 'Số nước mới không hợp lệ';
    } else if (value < Number(row.oldWater)) {
      errors.newWater = `Nước mới phải >= ${row.oldWater}`;
    }
  }
  return errors;
};

const utilitySlice = createSlice({
  name: 'utilities',
  initialState: {
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    rows: [],
    electricityTiers: [],
    rowErrors: {},
    loading: false,
    saving: false,
    statusMessage: null,
  },
  reducers: {
    setMonthYear: (state, action) => {
      state.month = action.payload.month;
      state.year = action.payload.year;
      state.statusMessage = null;
    },
    updateReadingField: (state, action) => {
      const { roomId, field, value } = action.payload;
      const row = state.rows.find((r) => r.roomId === roomId);
      if (row) {
        if (row[field] !== value) {
          row.isSaved = false;
        }
        row[field] = value;
        const errors = validateRow(row);
        if (Object.keys(errors).length > 0) {
          state.rowErrors[roomId] = errors;
        } else {
          delete state.rowErrors[roomId];
        }
      }
      state.statusMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUtilities.pending, (state) => {
        state.loading = true;
        state.rowErrors = {};
        state.statusMessage = null;
      })
      .addCase(fetchUtilities.fulfilled, (state, action) => {
        if (action.payload.month !== state.month || action.payload.year !== state.year) {
          return;
        }
        state.loading = false;
        state.rows = action.payload.items;
        state.electricityTiers = action.payload.electricityTiers || [];
      })
      .addCase(fetchUtilities.rejected, (state, action) => {
        if (action.meta.arg.month !== state.month || action.meta.arg.year !== state.year) {
          return;
        }
        state.loading = false;
        state.rows = [];
        state.statusMessage = { type: 'error', text: action.payload };
      })
      .addCase(saveBulkUtilities.pending, (state) => {
        state.saving = true;
        state.statusMessage = null;
      })
      .addCase(saveBulkUtilities.fulfilled, (state, action) => {
        state.saving = false;
        if (
          action.meta.arg.month !== state.month ||
          action.meta.arg.year !== state.year
        ) {
          return;
        }
        state.rowErrors = {};
        state.rows.forEach((row) => {
          if (row.newElectricity !== '' && row.newWater !== '') {
            row.isSaved = true;
          }
        });
        state.statusMessage = { type: 'success', text: action.payload.message };
      })
      .addCase(saveBulkUtilities.rejected, (state, action) => {
        state.saving = false;
        if (
          action.meta.arg.month !== state.month ||
          action.meta.arg.year !== state.year
        ) {
          return;
        }
        const payload = action.payload || {};
        if (payload.rowErrors) {
          state.rowErrors = payload.rowErrors;
        }
        state.statusMessage = {
          type: 'error',
          text: payload.message || 'Lưu thất bại, vui lòng kiểm tra các dòng báo đỏ.',
        };
      });
  },
});

export const { setMonthYear, updateReadingField } = utilitySlice.actions;
export default utilitySlice.reducer;