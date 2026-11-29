// Perfiles de chef en Redux: la lista pública (GET) y las escrituras del CHEF sobre su presentación (POST, PUT y foto).
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { logout } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

export const fetchChefProfiles = createAsyncThunk(
  "chefProfiles/fetchChefProfiles",
  async () => {
    const { data: cuerpo } = await axios.get(`${API_URL}/chef-profiles`);
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

// Rutas privadas (CHEF): el token viaja en el argumento.
export const createChefProfile = createAsyncThunk(
  "chefProfiles/createChefProfile",
  async ({ datos, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/chef-profiles`,
      datos,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el perfil creado, no la lista
  },
);

export const updateChefProfile = createAsyncThunk(
  "chefProfiles/updateChefProfile",
  async ({ id, datos, token }) => {
    const { data: cuerpo } = await axios.put(
      `${API_URL}/chef-profiles/${id}`,
      datos,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

// Multipart: no se escribe el Content-Type, el navegador lo arma con el boundary (a mano el backend no lee el archivo).
export const updateFotoChef = createAsyncThunk(
  "chefProfiles/updateFotoChef",
  async ({ id, archivo, token }) => {
    const formulario = new FormData();
    formulario.append("file", archivo);
    const { data: cuerpo } = await axios.put(
      `${API_URL}/chef-profiles/${id}/foto`,
      formulario,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el perfil con la fotoUrl nueva
  },
);

const chefProfilesSlice = createSlice({
  name: "chefProfiles",
  // errorEscritura es aparte de error: una escritura fallida no debe tapar la lista.
  initialState: {
    chefProfiles: [],
    loading: false,
    error: null,
    errorEscritura: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchChefProfiles.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null; // un error viejo de una escritura no se arrastra a la próxima visita
      })
      .addCase(fetchChefProfiles.fulfilled, (state, action) => {
        state.loading = false;
        state.chefProfiles = action.payload;
      })
      .addCase(fetchChefProfiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, el formulario desaparece mientras se guarda.
      .addCase(createChefProfile.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createChefProfile.fulfilled, (state, action) => {
        state.chefProfiles = [...state.chefProfiles, action.payload];
      })
      .addCase(createChefProfile.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateChefProfile.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateChefProfile.fulfilled, (state, action) => {
        const index = state.chefProfiles.findIndex(
          (perfil) => perfil.id === action.payload.id,
        );
        if (index !== -1) {
          state.chefProfiles[index] = action.payload;
        }
      })
      .addCase(updateChefProfile.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateFotoChef.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateFotoChef.fulfilled, (state, action) => {
        const index = state.chefProfiles.findIndex(
          (perfil) => perfil.id === action.payload.id,
        );
        if (index !== -1) {
          state.chefProfiles[index] = action.payload;
        }
      })
      .addCase(updateFotoChef.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Al cerrar sesión se limpia: un 401 viejo no debe cerrar la sesión del próximo chef.
      .addCase(logout, (state) => {
        state.errorEscritura = null;
      });
  },
});

export default chefProfilesSlice.reducer;
