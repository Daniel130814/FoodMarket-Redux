// Aviso del Toast: es estado de la interfaz, así que no tiene thunks, loading ni error.
import { createSlice } from "@reduxjs/toolkit";

const avisosSlice = createSlice({
  name: "avisos",
  // aviso: null o { texto, tipo } con tipo 'exito' o 'error'. id cambia en cada aviso para que la barra de tiempo
  // empiece de nuevo; al cerrar solo se oculta, así el texto no desaparece mientras el Toast baja.
  initialState: { aviso: null, visible: false, id: 0 },
  // Sin logout ni login: "Cerraste sesión" se muestra justo después del logout.
  reducers: {
    mostrarAviso: (state, action) => {
      state.aviso = action.payload;
      state.visible = true;
      state.id += 1;
    },
    cerrarAviso: (state) => {
      state.visible = false;
    },
  },
});

export const { mostrarAviso, cerrarAviso } = avisosSlice.actions;
export default avisosSlice.reducer;
