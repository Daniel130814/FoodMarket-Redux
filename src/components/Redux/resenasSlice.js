// Reseñas en Redux: GET públicos (las de un plato, las de un chef y todas) y las escrituras (crear y eliminar).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";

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
  // errorEscritura es aparte de error: un borrado fallido no debe hacer desaparecer la lista.
  initialState: { resenas: [], loading: false, error: null, errorEscritura: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchResenasByPlato.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResenasByPlato.fulfilled, (state, action) => {
        state.loading = false;
        state.resenas = action.payload;
      })
      .addCase(fetchResenasByPlato.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchResenasByChef.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchResenasByChef.fulfilled, (state, action) => {
        state.loading = false;
        state.resenas = action.payload;
      })
      .addCase(fetchResenasByChef.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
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
      // Se saca la reseña sin volver a pedirlas.
      .addCase(deleteResena.fulfilled, (state, action) => {
        state.resenas = state.resenas.filter((resena) => resena.id !== action.payload);
      })
      .addCase(deleteResena.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      });
  },
});

export default resenasSlice.reducer;
