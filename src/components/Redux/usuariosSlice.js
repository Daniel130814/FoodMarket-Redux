// Usuarios en Redux (rutas privadas): la cuenta propia (/users/me y contraseña) y, para el ADMIN, las demás cuentas.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  miUsuario: null,
  usuarios: [],
  usuarioActual: null, // el del diálogo de detalle del ADMIN
  loading: false,
  error: null,
  // El detalle tiene su propia carga: con loading, abrirlo taparía toda la vista de administración.
  loadingDetalle: false,
  errorDetalle: null,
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

// De acá para abajo, solo ADMIN.
export const fetchUsuarios = createAsyncThunk(
  "usuarios/fetchUsuarios",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const fetchUsuarioById = createAsyncThunk(
  "usuarios/fetchUsuarioById",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/users/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// datos: { username, nombre, apellido, email, password, role }.
export const createUsuario = createAsyncThunk(
  "usuarios/createUsuario",
  async ({ datos, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/users/createUser`,
      datos,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el usuario creado, no la lista
  },
);

// datos: { nombre, apellido, email }.
export const updateUsuario = createAsyncThunk(
  "usuarios/updateUsuario",
  async ({ id, datos, token }) => {
    const { data: cuerpo } = await axios.put(`${API_URL}/users/${id}`, datos, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

export const updateRolUsuario = createAsyncThunk(
  "usuarios/updateRolUsuario",
  async ({ id, role, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/users/${id}/role`,
      { role },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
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
      .addCase(fetchUsuarios.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchUsuarios.fulfilled, (state, action) => {
        state.loading = false;
        state.usuarios = action.payload;
      })
      .addCase(fetchUsuarios.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchUsuarioById.pending, (state) => {
        state.loadingDetalle = true;
        state.errorDetalle = null;
        state.errorEscritura = null;
        state.usuarioActual = null; // evita mostrar el usuario anterior
      })
      .addCase(fetchUsuarioById.fulfilled, (state, action) => {
        state.loadingDetalle = false;
        state.usuarioActual = action.payload;
      })
      .addCase(fetchUsuarioById.rejected, (state, action) => {
        state.loadingDetalle = false;
        state.errorDetalle = action.error.message;
      })
      .addCase(createUsuario.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createUsuario.fulfilled, (state, action) => {
        state.usuarios = [...state.usuarios, action.payload];
      })
      .addCase(createUsuario.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateUsuario.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateUsuario.fulfilled, (state, action) => {
        const index = state.usuarios.findIndex(
          (usuario) => usuario.id === action.payload.id,
        );
        if (index !== -1) {
          state.usuarios[index] = action.payload;
        }
      })
      .addCase(updateUsuario.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateRolUsuario.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateRolUsuario.fulfilled, (state, action) => {
        const index = state.usuarios.findIndex(
          (usuario) => usuario.id === action.payload.id,
        );
        if (index !== -1) {
          state.usuarios[index] = action.payload;
        }
        // El diálogo sigue abierto: tiene que mostrar el rol nuevo.
        if (state.usuarioActual?.id === action.payload.id) {
          state.usuarioActual = action.payload;
        }
      })
      .addCase(updateRolUsuario.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default usuariosSlice.reducer;
