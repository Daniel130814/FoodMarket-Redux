// Pagos en Redux (rutas privadas): la lista (GET), el pago del cliente (POST) y su estado, que cambia el ADMIN (PATCH).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  pagos: [],
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar la lista
};

// El token viaja en el argumento. El CLIENTE recibe los de sus pedidos y el ADMIN, todos.
export const fetchPagos = createAsyncThunk(
  "pagos/fetchPagos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/pagos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

// El monto lo fija el servidor.
export const createPago = createAsyncThunk(
  "pagos/createPago",
  async ({ medioPago, pedidoId, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/pagos/createPago`,
      { medioPago, pedidoId },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el pago creado, no la lista
  },
);

export const updateEstadoPago = createAsyncThunk(
  "pagos/updateEstadoPago",
  async ({ id, estado, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/pagos/${id}/estado`,
      { estado },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el pago con su estado nuevo
  },
);

const pagosSlice = createSlice({
  name: "pagos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPagos.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchPagos.fulfilled, (state, action) => {
        state.loading = false;
        state.pagos = action.payload;
      })
      .addCase(fetchPagos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la lista desaparece mientras se guarda.
      .addCase(createPago.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createPago.fulfilled, (state, action) => {
        state.pagos = [...state.pagos, action.payload];
      })
      .addCase(createPago.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateEstadoPago.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateEstadoPago.fulfilled, (state, action) => {
        const index = state.pagos.findIndex(
          (pago) => pago.id === action.payload.id,
        );
        if (index !== -1) {
          state.pagos[index] = action.payload;
        }
      })
      .addCase(updateEstadoPago.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default pagosSlice.reducer;
