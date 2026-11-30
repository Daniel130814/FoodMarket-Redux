// Aviso del Toast: es estado de la interfaz, así que no tiene thunks, loading ni error.
import { createSlice } from "@reduxjs/toolkit";

const avisosSlice = createSlice({
  name: "avisos",
  // aviso: null o { texto, tipo } con tipo 'exito' o 'error'.
  initialState: { aviso: null },
  // Sin logout ni login: "Cerraste sesión" se muestra justo después del logout.
  reducers: {
    mostrarAviso: (state, action) => {
      state.aviso = action.payload;
    },
    cerrarAviso: (state) => {
      state.aviso = null;
    },
  },
});

export const { mostrarAviso, cerrarAviso } = avisosSlice.actions;
export default avisosSlice.reducer;
