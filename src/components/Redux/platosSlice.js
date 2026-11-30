// Platos en Redux (rutas públicas): la lista con filtros, el plato del detalle y el recomendado de la portada.
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axios from "axios";
import { cancelarPedido, createPedido } from "./pedidosSlice";
import {
  createPlato,
  deleteDescuento,
  deletePlato,
  updateDescuento,
  updateEstadoPlato,
  updatePlato,
  updateStockPlato,
  uploadImagenPlato,
} from "./misPlatosSlice";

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

// Platos de un chef (filtro chefId del backend): van en platosDelChef para no pisar la lista del catálogo.
export const fetchPlatosByChef = createAsyncThunk(
  "platos/fetchPlatosByChef",
  async (chefId) => {
    const { data: cuerpo } = await axios.get(`${API_URL}/platos`, {
      params: { chefId },
    });
    return cuerpo.data ?? []; // un chef sin platos visibles llega como null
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

const platosSlice = createSlice({
  name: "platos",
  initialState: {
    platos: [],
    platoActual: null,
    recomendado: null,
    // Con qué filtros salió la lista de platos (null = todavía no se pidió; {} = lista completa).
    filtros: null,
    loading: false,
    error: null,
    // Los platos del chef de PerfilChef: carga y error propios, como las reseñas por chef.
    platosDelChef: [],
    loadingDelChef: false,
    errorDelChef: null,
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
        // Lista y filtros se guardan juntos: así la vista sabe si la lista del store le sirve. Sin argumento, lista completa.
        state.filtros = action.meta.arg ?? {};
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
      .addCase(fetchPlatosByChef.pending, (state) => {
        state.loadingDelChef = true;
        state.errorDelChef = null;
        state.platosDelChef = []; // evita mostrar los platos del chef anterior
      })
      .addCase(fetchPlatosByChef.fulfilled, (state, action) => {
        state.loadingDelChef = false;
        state.platosDelChef = action.payload;
      })
      .addCase(fetchPlatosByChef.rejected, (state, action) => {
        state.loadingDelChef = false;
        state.errorDelChef = action.error.message;
      })
      // Estas acciones cambian el stock o lo que se ve en el catálogo: se borran los filtros guardados, así el próximo
      // ingreso a Inicio o Catalogo vuelve a pedir la lista. Sin esto, el catálogo mostraría stock viejo.
      .addCase(createPedido.fulfilled, (state) => {
        state.filtros = null; // el checkout descuenta stock
      })
      .addCase(cancelarPedido.fulfilled, (state) => {
        state.filtros = null; // cancelar repone stock
      })
      .addCase(updateStockPlato.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(updateEstadoPlato.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(updateDescuento.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(deleteDescuento.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(deletePlato.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(createPlato.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(updatePlato.fulfilled, (state) => {
        state.filtros = null;
      })
      .addCase(uploadImagenPlato.fulfilled, (state) => {
        state.filtros = null;
      })
      // No toca loading ni error de la lista. Sin pending: se conserva el recomendado anterior y la portada no parpadea.
      .addCase(fetchPlatoRecomendado.fulfilled, (state, action) => {
        state.recomendado = action.payload;
      })
      // Si falla, la portada cae al primer plato publicado.
      .addCase(fetchPlatoRecomendado.rejected, (state) => {
        state.recomendado = null;
      });
  },
});

export default platosSlice.reducer;
