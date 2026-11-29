// Subpedidos del chef en Redux (rutas privadas): la lista (Header, Mis ventas y Pedidos recibidos) y avanzar su estado.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  subpedidos: [],
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: un cambio fallido no debe tapar la lista
};

// Ruta privada: el token y el userId (en la API el chefId es el id del usuario) viajan en el argumento.
export const fetchSubpedidosChef = createAsyncThunk(
  "subpedidos/fetchSubpedidosChef",
  async ({ token, userId }) => {
    const { data: cuerpo } = await axios.get(
      `${API_URL}/subpedidos/chef/${userId}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const updateEstadoSubpedido = createAsyncThunk(
  "subpedidos/updateEstadoSubpedido",
  async ({ id, estado, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/subpedidos/${id}/estado`,
      { estado },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el subpedido con su estado nuevo
  },
);

const subpedidosSlice = createSlice({
  name: "subpedidos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchSubpedidosChef.pending, (state) => {
        state.loading = true;
        state.error = null; // subpedidos se conserva: el globito del Header no parpadea en cada refresco
        state.errorEscritura = null;
      })
      .addCase(fetchSubpedidosChef.fulfilled, (state, action) => {
        state.loading = false;
        state.subpedidos = action.payload;
      })
      .addCase(fetchSubpedidosChef.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // El cambio no toca loading: si no, la lista desaparece mientras se guarda.
      .addCase(updateEstadoSubpedido.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateEstadoSubpedido.fulfilled, (state, action) => {
        const index = state.subpedidos.findIndex(
          (subpedido) => subpedido.id === action.payload.id,
        );
        if (index !== -1) {
          state.subpedidos[index] = action.payload;
        }
      })
      .addCase(updateEstadoSubpedido.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión (el próximo chef no ve las ventas del anterior) y otra vez al ingresar: un pedido
      // que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default subpedidosSlice.reducer;
