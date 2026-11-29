// Usuarios en Redux (rutas privadas): la cuenta propia (GET y PUT /users/me) y el cambio de contraseña.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  miUsuario: null,
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar los datos
};

// El token viaja en el argumento.
export const fetchMiUsuario = createAsyncThunk(
  "usuarios/fetchMiUsuario",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// datos: { nombre, apellido, email }. authSlice también la escucha para actualizar el nombre de la sesión.
export const updateMiUsuario = createAsyncThunk(
  "usuarios/updateMiUsuario",
  async ({ datos, token }) => {
    const { data: cuerpo } = await axios.put(`${API_URL}/users/me`, datos, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data; // el usuario editado
  },
);

// La API responde data: null y el token sigue valiendo: no hay nada que guardar.
export const updatePassword = createAsyncThunk(
  "usuarios/updatePassword",
  async ({ actual, nueva, token }) => {
    await axios.put(
      `${API_URL}/users/me/password`,
      { actual, nueva },
      { headers: { Authorization: `Bearer ${token}` } },
    );
  },
);

const usuariosSlice = createSlice({
  name: "usuarios",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMiUsuario.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchMiUsuario.fulfilled, (state, action) => {
        state.loading = false;
        state.miUsuario = action.payload;
      })
      .addCase(fetchMiUsuario.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, el formulario desaparece mientras se guarda.
      .addCase(updateMiUsuario.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateMiUsuario.fulfilled, (state, action) => {
        state.miUsuario = action.payload;
      })
      .addCase(updateMiUsuario.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updatePassword.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updatePassword.fulfilled, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updatePassword.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default usuariosSlice.reducer;
