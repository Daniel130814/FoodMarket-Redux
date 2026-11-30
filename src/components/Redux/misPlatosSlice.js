// Publicaciones del chef en Redux (rutas privadas): su lista, el plato que está editando y los cambios.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

const initialState = {
  misPlatos: [], // las publicaciones del chef, en cualquier estado
  platoPropio: null, // el que está editando
  loading: false,
  error: null,
  errorEscritura: null, // aparte de error: una escritura fallida no debe tapar la lista
};

// Todas son rutas privadas: el token viaja en el argumento.
export const fetchMisPlatos = createAsyncThunk(
  "misPlatos/fetchMisPlatos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos/mis-platos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // sin platos llega null
  },
);

export const updateStockPlato = createAsyncThunk(
  "misPlatos/updateStockPlato",
  async ({ id, stockDisponible, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/platos/${id}/stock`,
      { stockDisponible },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el plato actualizado
  },
);

export const updateEstadoPlato = createAsyncThunk(
  "misPlatos/updateEstadoPlato",
  async ({ id, estado, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/platos/${id}/estado`,
      { estado },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

export const updateDescuento = createAsyncThunk(
  "misPlatos/updateDescuento",
  async ({ id, porcentaje, token }) => {
    const { data: cuerpo } = await axios.patch(
      `${API_URL}/platos/${id}/descuento`,
      { porcentaje },
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

export const deleteDescuento = createAsyncThunk(
  "misPlatos/deleteDescuento",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.delete(
      `${API_URL}/platos/${id}/descuento`,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data;
  },
);

// El backend borra el plato o, si tiene historial, lo pausa: solo el "message" dice cuál de las dos pasó.
export const deletePlato = createAsyncThunk(
  "misPlatos/deletePlato",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.delete(`${API_URL}/platos/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { id, pausado: cuerpo.message.startsWith("Plato pausado") };
  },
);

// El plato que se edita: con token, porque un BORRADOR o PAUSADO solo se le devuelve a su dueño.
export const fetchPlatoPropio = createAsyncThunk(
  "misPlatos/fetchPlatoPropio",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// datos: el PlatoRequest completo.
export const createPlato = createAsyncThunk(
  "misPlatos/createPlato",
  async ({ datos, token }) => {
    const { data: cuerpo } = await axios.post(
      `${API_URL}/platos/createPlato`,
      datos,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // solo el plato creado, no la lista
  },
);

// El PUT reemplaza el plato entero.
export const updatePlato = createAsyncThunk(
  "misPlatos/updatePlato",
  async ({ id, datos, token }) => {
    const { data: cuerpo } = await axios.put(`${API_URL}/platos/${id}`, datos, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// Multipart: no se escribe el Content-Type, el navegador lo arma con el boundary (a mano el backend no lee el archivo).
export const uploadImagenPlato = createAsyncThunk(
  "misPlatos/uploadImagenPlato",
  async ({ id, archivo, token }) => {
    const formulario = new FormData();
    formulario.append("file", archivo);
    const { data: cuerpo } = await axios.post(
      `${API_URL}/platos/${id}/imagenes`,
      formulario,
      { headers: { Authorization: `Bearer ${token}` } },
    );
    return cuerpo.data; // el plato con la URL nueva
  },
);

const misPlatosSlice = createSlice({
  name: "misPlatos",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMisPlatos.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
      })
      .addCase(fetchMisPlatos.fulfilled, (state, action) => {
        state.loading = false;
        state.misPlatos = action.payload;
      })
      .addCase(fetchMisPlatos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // Las escrituras no tocan loading: si no, la lista desaparece mientras se guarda.
      .addCase(updateStockPlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateStockPlato.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(updateStockPlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateEstadoPlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateEstadoPlato.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(updateEstadoPlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(updateDescuento.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updateDescuento.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(updateDescuento.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deleteDescuento.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(deleteDescuento.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(deleteDescuento.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(deletePlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(deletePlato.fulfilled, (state, action) => {
        const { id, pausado } = action.payload;
        if (!pausado) {
          state.misPlatos = state.misPlatos.filter((plato) => plato.id !== id);
          return;
        }
        const index = state.misPlatos.findIndex((plato) => plato.id === id);
        if (index !== -1) {
          state.misPlatos[index].estado = "PAUSADO";
        }
      })
      .addCase(deletePlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(fetchPlatoPropio.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorEscritura = null;
        state.platoPropio = null; // evita mostrar el plato anterior
      })
      .addCase(fetchPlatoPropio.fulfilled, (state, action) => {
        state.loading = false;
        state.platoPropio = action.payload;
      })
      .addCase(fetchPlatoPropio.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(createPlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(createPlato.fulfilled, (state, action) => {
        state.misPlatos = [...state.misPlatos, action.payload];
      })
      .addCase(createPlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // No tocan platoPropio: si falla un paso, el formulario sigue como estaba y reintentar no duplica fotos.
      .addCase(updatePlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(updatePlato.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(updatePlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      .addCase(uploadImagenPlato.pending, (state) => {
        state.errorEscritura = null;
      })
      .addCase(uploadImagenPlato.fulfilled, (state, action) => {
        const index = state.misPlatos.findIndex(
          (plato) => plato.id === action.payload.id,
        );
        if (index !== -1) {
          state.misPlatos[index] = action.payload;
        }
      })
      .addCase(uploadImagenPlato.rejected, (state, action) => {
        state.errorEscritura = action.error.message;
      })
      // Se vacían al cerrar sesión y otra vez al ingresar: un pedido que respondió tarde pudo dejar un 401 viejo.
      .addCase(logout, () => initialState)
      .addCase(login.fulfilled, () => initialState)
      .addCase(register.fulfilled, () => initialState);
  },
});

export default misPlatosSlice.reducer;
