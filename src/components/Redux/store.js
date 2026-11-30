// Store de Redux: cada slice se suma en `reducer` a medida que se migra.
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import platosReducer from "./platosSlice";
import misPlatosReducer from "./misPlatosSlice";
import categoriasReducer from "./categoriasSlice";
import ingredientesReducer from "./ingredientesSlice";
import resenasReducer from "./resenasSlice";
import subpedidosReducer from "./subpedidosSlice";
import carritoReducer from "./carritoSlice";
import chefProfilesReducer from "./chefProfilesSlice";
import domiciliosReducer from "./domiciliosSlice";
import pedidosReducer from "./pedidosSlice";
import pagosReducer from "./pagosSlice";
import usuariosReducer from "./usuariosSlice";
import avisosReducer from "./avisosSlice";
import favoritosReducer from "./favoritosSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    platos: platosReducer,
    misPlatos: misPlatosReducer,
    categorias: categoriasReducer,
    ingredientes: ingredientesReducer,
    resenas: resenasReducer,
    subpedidos: subpedidosReducer,
    carrito: carritoReducer,
    chefProfiles: chefProfilesReducer,
    domicilios: domiciliosReducer,
    pedidos: pedidosReducer,
    pagos: pagosReducer,
    usuarios: usuariosReducer,
    avisos: avisosReducer,
    favoritos: favoritosReducer,
  },
});
