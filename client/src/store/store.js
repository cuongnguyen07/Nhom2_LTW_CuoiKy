import { configureStore } from '@reduxjs/toolkit';
import utilityReducer from './utilitySlice.js';

export const store = configureStore({
  reducer: {
    utilities: utilityReducer,
  },
});