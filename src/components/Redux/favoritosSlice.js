// Favoritos del cliente autenticado. Los cambios confirmados se aplican al listado del store.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchFavoritos = createAsyncThunk(
  "favoritos/fetchFavoritos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/favoritos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? [];
  },
);

export const addFavorito = createAsyncThunk(
  "favoritos/addFavorito",
  async ({ platoId, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/favoritos/${platoId}`,
      null,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

export const deleteFavorito = createAsyncThunk(
  "favoritos/deleteFavorito",
  async ({ platoId, token }) => {
    await axios.delete(`${API_URL}/favoritos/${platoId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return platoId;
  },
);

const initialState = {
  favoritos: [],
  loading: false,
  cargados: false,
  guardando: false,
  error: null,
  errorEscritura: null,
  solicitudId: null,
};

const favoritosSlice = createSlice({
  name: "favoritos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavoritos.pending, (state, action) => {
        state.solicitudId = action.meta.requestId;
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchFavoritos.fulfilled, (state, action) => {
        // El id evita aplicar respuestas tardías de otra sesión.
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.loading = false;
        state.cargados = true;
        state.favoritos = action.payload;
      })
      .addCase(fetchFavoritos.rejected, (state, action) => {
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(addFavorito.pending, (state, action) => {
        state.solicitudId = action.meta.requestId;
        state.guardando = true;
        state.errorEscritura = null;
      })
      .addCase(addFavorito.fulfilled, (state, action) => {
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.guardando = false;
        state.favoritos = [action.payload, ...state.favoritos];
      })
      .addCase(addFavorito.rejected, (state, action) => {
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.guardando = false;
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteFavorito.pending, (state, action) => {
        state.solicitudId = action.meta.requestId;
        state.guardando = true;
        state.errorEscritura = null;
      })
      .addCase(deleteFavorito.fulfilled, (state, action) => {
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.guardando = false;
        state.favoritos = state.favoritos.filter((plato) => plato.id !== action.payload);
      })
      .addCase(deleteFavorito.rejected, (state, action) => {
        if (state.solicitudId !== action.meta.requestId) return;
        state.solicitudId = null;
        state.guardando = false;
        state.errorEscritura = action.error.message;
      })
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default favoritosSlice.reducer;
