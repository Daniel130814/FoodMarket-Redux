// Categorías en Redux: GET público (chips del catálogo, portada y selector de platos) y escrituras del ADMIN (POST, PUT, DELETE).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { logout } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchCategorias = createAsyncThunk(
  "categorias/fetchCategorias",
  async () => {
    const { data: cuerpo } = await axios.get(`${API_URL}/categories`);
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

// Rutas privadas (solo ADMIN): el token viaja en el argumento.
export const createCategoria = createAsyncThunk(
  "categorias/createCategoria",
  async ({ description, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/categories/createCategory`,
      { description },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo la categoría creada, no la lista
  },
);

export const updateCategoria = createAsyncThunk(
  "categorias/updateCategoria",
  async ({ id, description, token }) => {
    const { data: cuerpo } = await axios.put(
      `${API_URL}/categories/${id}`,
      { description },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // la categoría editada
  },
);

export const deleteCategoria = createAsyncThunk(
  "categorias/deleteCategoria",
  async ({ id, token }) => {
    await axios.delete(`${API_URL}/categories/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return id; // el backend responde data: null, así que devolvemos el id
  },
);

const categoriasSlice = createSlice({
  name: "categorias",
  // errorEscritura es aparte de error: una escritura fallida no debe tapar la lista.
  initialState: {
    categorias: [],
    loading: false,
    error: null,
    errorEscritura: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategorias.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null; // un error viejo de una escritura no se arrastra a la próxima visita
      })
      .addCase(fetchCategorias.fulfilled, (state, action) => {
        state.loading = false;
        state.categorias = action.payload;
      })
      .addCase(fetchCategorias.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la lista desaparece mientras se guarda.
      .addCase(createCategoria.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createCategoria.fulfilled, (state, action) => {
        state.categorias = [...state.categorias, action.payload];
      })
      .addCase(createCategoria.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateCategoria.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateCategoria.fulfilled, (state, action) => {
        const index = state.categorias.findIndex(
          (categoria) => categoria.id === action.payload.id,
        );
        if (index !== -1) {
          state.categorias[index] = action.payload;
        }
      })
      .addCase(updateCategoria.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteCategoria.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(deleteCategoria.fulfilled, (state, action) => {
        state.categorias = state.categorias.filter(
          (categoria) => categoria.id !== action.payload,
        );
      })
      .addCase(deleteCategoria.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Al cerrar sesión se limpia: un 401 viejo no debe cerrar la sesión del próximo ADMIN.
      .addCase(logout, (state) => {
        state.errorEscritura = null;
      });
  },
});

export default categoriasSlice.reducer;
