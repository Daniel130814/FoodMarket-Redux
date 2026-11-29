// Pedidos del cliente en Redux (rutas privadas): la lista (GET /orders), el checkout (POST) y cancelar (PATCH).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  pedidos: [],
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar la lista
};

// El token viaja en el argumento.
export const fetchPedidos = createAsyncThunk(
  "pedidos/fetchPedidos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/orders`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

// Checkout: la cesta pasa a ser un pedido y el backend la vacía.
export const createPedido = createAsyncThunk(
  "pedidos/createPedido",
  async ({ domicilioEntregaId, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/carrito/checkout`,
      { domicilioEntregaId },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el pedido creado
  },
);

export const cancelarPedido = createAsyncThunk(
  "pedidos/cancelarPedido",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/orders/${id}/cancelar`,
      null, // la API no pide body
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el pedido cancelado
  },
);

const pedidosSlice = createSlice({
  name: "pedidos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPedidos.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchPedidos.fulfilled, (state, action) => {
        state.loading = false;
        state.pedidos = action.payload;
      })
      .addCase(fetchPedidos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la lista desaparece mientras se guarda.
      .addCase(createPedido.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createPedido.fulfilled, (state, action) => {
        state.pedidos = [...state.pedidos, action.payload];
      })
      .addCase(createPedido.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(cancelarPedido.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(cancelarPedido.fulfilled, (state, action) => {
        const index = state.pedidos.findIndex(
          (pedido) => pedido.id === action.payload.id,
        );
        if (index !== -1) {
          state.pedidos[index] = action.payload;
        }
      })
      .addCase(cancelarPedido.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default pedidosSlice.reducer;
