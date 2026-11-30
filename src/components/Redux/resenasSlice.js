// Reseñas en Redux: GET públicos (todas, las de un plato y las de un chef, cada uno en su array) y las escrituras.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchResenasByPlato = createAsyncThunk(
  "resenas/fetchResenasByPlato",
  async (platoId) => {
    const { data: cuerpo } = await axios.get(
      `${API_URL}/resenas/plato/${platoId}`,
    );
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const fetchResenasByChef = createAsyncThunk(
  "resenas/fetchResenasByChef",
  async (chefId) => {
    const { data: cuerpo } = await axios.get(
      `${API_URL}/resenas/chef/${chefId}`,
    );
    return cuerpo.data ?? []; // sin reseñas llega null
  },
);

export const fetchResenas = createAsyncThunk(
  "resenas/fetchResenas",
  async () => {
    const { data: cuerpo } = await axios.get(`${API_URL}/resenas`);
    return cuerpo.data ?? [];
  },
);

// POST /resenas/createResena (CLIENTE): ruta privada, el token viaja en el argumento. El comentario es opcional.
export const createResena = createAsyncThunk(
  "resenas/createResena",
  async ({ calificacion, comentario, platoId, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/resenas/createResena`,
      { calificacion, comentario, platoId },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo la reseña creada, no la lista
  },
);

// DELETE /resenas/{id} (autor o ADMIN): ruta privada, el token viaja en el argumento. Devuelve el id borrado.
export const deleteResena = createAsyncThunk(
  "resenas/deleteResena",
  async ({ id, token }) => {
    await axios.delete(`${API_URL}/resenas/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return id;
  },
);

const resenasSlice = createSlice({
  name: "resenas",
  initialState: {
    resenas: [], // todas
    resenasDelPlato: [],
    resenasDelChef: [],
    loading: false,
    error: null,
    // El perfil del chef pide dos listas a la vez: la suya lleva carga y error propios.
    loadingChef: false,
    errorChef: null,
    errorEscritura: null, // aparte de error: un borrado fallido no debe hacer desaparecer la lista
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchResenasByPlato.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.resenasDelPlato = []; // evita mostrar las del plato anterior
      })
      .addCase(fetchResenasByPlato.fulfilled, (state, action) => {
        state.loading = false;
        state.resenasDelPlato = action.payload;
      })
      .addCase(fetchResenasByPlato.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchResenasByChef.pending, (state) => {
        state.loadingChef = true;
        state.errorChef = null;
        state.resenasDelChef = []; // evita mostrar las del chef anterior
      })
      .addCase(fetchResenasByChef.fulfilled, (state, action) => {
        state.loadingChef = false;
        state.resenasDelChef = action.payload;
      })
      .addCase(fetchResenasByChef.rejected, (state, action) => {
        state.loadingChef = false;
        state.errorChef = action.error.message;
      })
      .addCase(fetchResenas.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResenas.fulfilled, (state, action) => {
        state.loading = false;
        state.resenas = action.payload;
      })
      .addCase(fetchResenas.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading ni error de la lista: solo errorEscritura.
      .addCase(createResena.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createResena.fulfilled, (state, action) => {
        state.resenas = [...state.resenas, action.payload];
      })
      .addCase(createResena.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteResena.pending, (state) => {
        state.errorEscritura = null;
      })
      // Se saca la reseña de las tres listas, sin volver a pedirlas.
      .addCase(deleteResena.fulfilled, (state, action) => {
        state.resenas = state.resenas.filter((resena) => resena.id !== action.payload);
        state.resenasDelPlato = state.resenasDelPlato.filter((resena) => resena.id !== action.payload);
        state.resenasDelChef = state.resenasDelChef.filter((resena) => resena.id !== action.payload);
      })
      .addCase(deleteResena.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Un 401 viejo no debe cerrar la sesión siguiente. Las listas son públicas y no se vacían.
      .addCase(logout, (state) => {
        state.errorEscritura = null;
      })
      .addCase(login.fulfilled, (state) => {
        state.errorEscritura = null;
      })
      .addCase(register.fulfilled, (state) => {
        state.errorEscritura = null;
      });
  },
});

export default resenasSlice.reducer;
