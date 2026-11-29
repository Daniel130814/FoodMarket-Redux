// Cesta del CLIENTE en Redux: GET y escrituras de /carrito (rutas privadas, el token viaja en el argumento).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { logout } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchCarrito = createAsyncThunk(
  "carrito/fetchCarrito",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/carrito`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// Si el plato ya estaba, el backend suma la cantidad. Devuelve la cesta entera.
export const addItemCarrito = createAsyncThunk(
  "carrito/addItemCarrito",
  async ({ platoId, cantidad, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/carrito/items`,
      { platoId, cantidad },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

// Reemplaza la cantidad del ítem (itemId no es el id del plato). Devuelve la cesta entera.
export const updateItemCarrito = createAsyncThunk(
  "carrito/updateItemCarrito",
  async ({ itemId, cantidad, token }) => {
    const { data: cuerpo } = await axios.put(
      `${API_URL}/carrito/items/${itemId}`,
      { cantidad },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

export const deleteItemCarrito = createAsyncThunk(
  "carrito/deleteItemCarrito",
  async ({ itemId, token }) => {
    await axios.delete(`${API_URL}/carrito/items/${itemId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return itemId; // el backend responde data: null, así que devolvemos el id
  },
);

export const clearCarrito = createAsyncThunk(
  "carrito/clearCarrito",
  async ({ token }) => {
    await axios.delete(`${API_URL}/carrito`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
);

const initialState = {
  carrito: { id: null, items: [], totalEstimado: 0 },
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar la cesta
};

const carritoSlice = createSlice({
  name: "carrito",
  initialState,
  reducers: {
    // El checkout ya vació la cesta en el backend: se limpia la copia sin otro pedido.
    carritoVaciado: (state) => {
      state.carrito.items = [];
      state.carrito.totalEstimado = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCarrito.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchCarrito.fulfilled, (state, action) => {
        state.loading = false;
        state.carrito = action.payload;
      })
      .addCase(fetchCarrito.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la cesta desaparece mientras se guarda.
      .addCase(addItemCarrito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(addItemCarrito.fulfilled, (state, action) => {
        state.carrito = action.payload;
      })
      .addCase(addItemCarrito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateItemCarrito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateItemCarrito.fulfilled, (state, action) => {
        state.carrito = action.payload;
      })
      .addCase(updateItemCarrito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteItemCarrito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(deleteItemCarrito.fulfilled, (state, action) => {
        state.carrito.items = state.carrito.items.filter(
          (item) => item.id !== action.payload,
        );
        // El DELETE no devuelve la cesta: el total se recalcula acá (redondeado a 2 decimales).
        const total = state.carrito.items.reduce(
          (suma, item) => suma + item.subtotalEstimado,
          0,
        );
        state.carrito.totalEstimado = Math.round(total * 100) / 100;
      })
      .addCase(deleteItemCarrito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(clearCarrito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(clearCarrito.fulfilled, (state) => {
        state.carrito.items = [];
        state.carrito.totalEstimado = 0;
      })
      .addCase(clearCarrito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Al cerrar sesión se vacía: la próxima persona no hereda los platos.
      .addCase(logout, () => initialState);
  },
});

export const { carritoVaciado } = carritoSlice.actions;
export default carritoSlice.reducer;
