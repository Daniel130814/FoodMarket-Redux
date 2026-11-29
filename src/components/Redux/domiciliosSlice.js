// Domicilios del cliente en Redux (rutas privadas): GET /domicilios y alta (POST), para el checkout.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  domicilios: [],
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: un alta fallida no debe tapar la lista
};

// El token viaja en el argumento.
export const fetchDomicilios = createAsyncThunk(
  "domicilios/fetchDomicilios",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/domicilios`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const createDomicilio = createAsyncThunk(
  "domicilios/createDomicilio",
  async ({ datos, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/domicilios/createDomicilio`,
      datos,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el domicilio creado, no la lista
  },
);

const domiciliosSlice = createSlice({
  name: "domicilios",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDomicilios.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchDomicilios.fulfilled, (state, action) => {
        state.loading = false;
        state.domicilios = action.payload;
      })
      .addCase(fetchDomicilios.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // El alta no toca loading: si no, el checkout desaparece mientras se guarda.
      .addCase(createDomicilio.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createDomicilio.fulfilled, (state, action) => {
        state.domicilios = [...state.domicilios, action.payload];
      })
      .addCase(createDomicilio.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default domiciliosSlice.reducer;
