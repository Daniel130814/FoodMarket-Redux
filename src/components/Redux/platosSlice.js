// Platos en Redux: la lista pública (con filtros), el plato del detalle, el recomendado de la portada y, para el CHEF,
// sus publicaciones (misPlatos) con sus cambios.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { login, logout, register } from "./authSlice";

const API_URL = import.meta.env.VITE_API_URL;

// Los filtros (nombre, categoriaId, precioMin, precioMax) viajan como query params.
export const fetchPlatos = createAsyncThunk(
  "platos/fetchPlatos",
  async (filtros) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos`, {
      params: filtros,
    });
    return cuerpo.data ?? []; // la lista vacía llega como null
  },
);

export const fetchPlatoById = createAsyncThunk(
  "platos/fetchPlatoById",
  async (id) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos/${id}`);
    return cuerpo.data;
  },
);

// Plato destacado de la portada: el filtro `nombre` busca por coincidencia parcial; se queda con uno visible.
export const fetchPlatoRecomendado = createAsyncThunk(
  "platos/fetchPlatoRecomendado",
  async (nombre) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos`, {
      params: { nombre },
    });
    const visible = (cuerpo.data ?? []).find(
      (plato) => plato.estado === "PUBLICADO" || plato.estado === "AGOTADO",
    );
    return visible ?? null;
  },
);

// De acá para abajo, rutas privadas del CHEF: el token viaja en el argumento.
export const fetchMisPlatos = createAsyncThunk(
  "platos/fetchMisPlatos",
  async ({ token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos/mis-platos`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data ?? []; // sin platos llega null
  },
);

export const updateStockPlato = createAsyncThunk(
  "platos/updateStockPlato",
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
  "platos/updateEstadoPlato",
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
  "platos/updateDescuento",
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
  "platos/deleteDescuento",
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
  "platos/deletePlato",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.delete(`${API_URL}/platos/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return { id, pausado: cuerpo.message.startsWith("Plato pausado") };
  },
);

// El plato que se edita: con token, porque un BORRADOR o PAUSADO solo se le devuelve a su dueño.
export const fetchPlatoPropio = createAsyncThunk(
  "platos/fetchPlatoPropio",
  async ({ id, token }) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// datos: el PlatoRequest completo.
export const createPlato = createAsyncThunk(
  "platos/createPlato",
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
  "platos/updatePlato",
  async ({ id, datos, token }) => {
    const { data: cuerpo } = await axios.put(`${API_URL}/platos/${id}`, datos, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return cuerpo.data;
  },
);

// Multipart: no se escribe el Content-Type, el navegador lo arma con el boundary (a mano el backend no lee el archivo).
export const uploadImagenPlato = createAsyncThunk(
  "platos/uploadImagenPlato",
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

// Reemplaza en misPlatos el plato que devolvió el backend (sirve para todos los cambios).
const reemplazarMiPlato = (state, action) => {
  const index = state.misPlatos.findIndex(
    (plato) => plato.id === action.payload.id,
  );
  if (index !== -1) {
    state.misPlatos[index] = action.payload;
  }
};

// Una escritura no toca loading: solo limpia o guarda errorEscritura.
const limpiarErrorEscritura = (state) => {
  state.errorEscritura = null;
};
const guardarErrorEscritura = (state, action) => {
  state.errorEscritura = action.error.message;
};

// Lo que es del chef se vacía al cerrar sesión y otra vez al ingresar (un pedido tardío pudo dejar un 401 viejo).
const vaciarLoDelChef = (state) => {
  state.misPlatos = [];
  state.platoPropio = null;
  state.error = null;
  state.errorEscritura = null;
};

const platosSlice = createSlice({
  name: "platos",
  initialState: {
    platos: [],
    platoActual: null,
    recomendado: null,
    misPlatos: [], // las publicaciones del chef, en cualquier estado
    platoPropio: null, // el que el chef está editando
    loading: false,
    error: null,
    errorEscritura: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPlatos.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPlatos.fulfilled, (state, action) => {
        state.loading = false;
        state.platos = action.payload;
      })
      .addCase(fetchPlatos.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchPlatoById.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.platoActual = null; // evita mostrar el plato anterior
      })
      .addCase(fetchPlatoById.fulfilled, (state, action) => {
        state.loading = false;
        state.platoActual = action.payload;
      })
      .addCase(fetchPlatoById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      // No toca loading ni error de la lista. Sin pending: se conserva el recomendado anterior y la portada no parpadea.
      .addCase(fetchPlatoRecomendado.fulfilled, (state, action) => {
        state.recomendado = action.payload;
      })
      // Si falla, la portada cae al primer plato publicado.
      .addCase(fetchPlatoRecomendado.rejected, (state) => {
        state.recomendado = null;
      })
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
      .addCase(updateStockPlato.pending, limpiarErrorEscritura)
      .addCase(updateStockPlato.fulfilled, reemplazarMiPlato)
      .addCase(updateStockPlato.rejected, guardarErrorEscritura)
      .addCase(updateEstadoPlato.pending, limpiarErrorEscritura)
      .addCase(updateEstadoPlato.fulfilled, reemplazarMiPlato)
      .addCase(updateEstadoPlato.rejected, guardarErrorEscritura)
      .addCase(updateDescuento.pending, limpiarErrorEscritura)
      .addCase(updateDescuento.fulfilled, reemplazarMiPlato)
      .addCase(updateDescuento.rejected, guardarErrorEscritura)
      .addCase(deleteDescuento.pending, limpiarErrorEscritura)
      .addCase(deleteDescuento.fulfilled, reemplazarMiPlato)
      .addCase(deleteDescuento.rejected, guardarErrorEscritura)
      .addCase(deletePlato.pending, limpiarErrorEscritura)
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
      .addCase(deletePlato.rejected, guardarErrorEscritura)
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
      .addCase(createPlato.pending, limpiarErrorEscritura)
      .addCase(createPlato.fulfilled, (state, action) => {
        state.misPlatos = [...state.misPlatos, action.payload];
      })
      .addCase(createPlato.rejected, guardarErrorEscritura)
      // No tocan platoPropio: si falla un paso, el formulario sigue como estaba y reintentar no duplica fotos.
      .addCase(updatePlato.pending, limpiarErrorEscritura)
      .addCase(updatePlato.fulfilled, reemplazarMiPlato)
      .addCase(updatePlato.rejected, guardarErrorEscritura)
      .addCase(uploadImagenPlato.pending, limpiarErrorEscritura)
      .addCase(uploadImagenPlato.fulfilled, reemplazarMiPlato)
      .addCase(uploadImagenPlato.rejected, guardarErrorEscritura)
      .addCase(logout, vaciarLoDelChef)
      .addCase(login.fulfilled, vaciarLoDelChef)
      .addCase(register.fulfilled, vaciarLoDelChef);
  },
});

export default platosSlice.reducer;
