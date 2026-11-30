// Favoritos en Redux (solo CLIENTE, rutas privadas): la lista de platos guardados (GET), guardar (POST) y quitar (DELETE).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  favoritos: [],
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar la lista
};

// El token viaja en el argumento.
export const fetchFavoritos = createAsyncThunk(
  "favoritos/fetchFavoritos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/favoritos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const addFavorito = createAsyncThunk(
  "favoritos/addFavorito",
  async ({ platoId, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/favoritos/${platoId}`,
      null, // el plato va en la URL: no hay body
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el plato guardado, no la lista
  },
);

export const deleteFavorito = createAsyncThunk(
  "favoritos/deleteFavorito",
  async ({ platoId, token }) => {
    await axios.delete(`${API_URL}/favoritos/${platoId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return platoId; // el backend responde data: null, así que devolvemos el id
  },
);

const favoritosSlice = createSlice({
  name: "favoritos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavoritos.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchFavoritos.fulfilled, (state, action) => {
        state.loading = false;
        state.favoritos = action.payload;
      })
      .addCase(fetchFavoritos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la lista desaparece mientras se guarda.
      .addCase(addFavorito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(addFavorito.fulfilled, (state, action) => {
        state.favoritos = [...state.favoritos, action.payload];
      })
      .addCase(addFavorito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteFavorito.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(deleteFavorito.fulfilled, (state, action) => {
        state.favoritos = state.favoritos.filter(
          (plato) => plato.id !== action.payload,
        );
      })
      .addCase(deleteFavorito.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default favoritosSlice.reducer;
