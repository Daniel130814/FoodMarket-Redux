# Guion de defensa: Redux en Appetitos (3.ª entrega)

## 1. Estructura del store

`main.jsx` envuelve la app con `<Provider store={store}>`. `store.js` junta los slices con `configureStore`. Todo vive en `src/components/Redux/` (carpeta plana, como la demo de la profesora).

| Slice (`state.<clave>`) | Qué guarda | Thunks |
| ----------------------- | ---------- | ------ |
| `auth` | Sesión: `user`, `token`, `isAuthenticated`, `loading`, `error` | `login`, `register` y el reducer `logout` |
| `platos` | `platos` (con filtros), `platoActual` (detalle) y `recomendado` (portada). Solo rutas públicas | `fetchPlatos`, `fetchPlatoById`, `fetchPlatoRecomendado` |
| `misPlatos` | `misPlatos` (las publicaciones del chef) y `platoPropio` (el que está editando) | `fetchMisPlatos`, `fetchPlatoPropio`, `createPlato`, `updatePlato`, `uploadImagenPlato`, `updateStockPlato`, `updateEstadoPlato`, `updateDescuento`, `deleteDescuento`, `deletePlato` |
| `categorias` | `categorias` | `fetchCategorias`, `createCategoria`, `updateCategoria`, `deleteCategoria` |
| `ingredientes` | `ingredientes` para armar un plato | `fetchIngredientes` |
| `resenas` | `resenas` (todas), `resenasDelPlato` y `resenasDelChef` (esta con `loadingChef` y `errorChef`) | `fetchResenas`, `fetchResenasByPlato`, `fetchResenasByChef`, `createResena`, `deleteResena` |
| `chefProfiles` | `chefProfiles` (la presentación de cada chef) | `fetchChefProfiles`, `createChefProfile`, `updateChefProfile`, `updateFotoChef` |
| `carrito` | `carrito` (`id`, `items`, `totalEstimado`) | `fetchCarrito`, `addItemCarrito`, `updateItemCarrito`, `deleteItemCarrito`, `clearCarrito` y el reducer `carritoVaciado` |
| `domicilios` | `domicilios` del cliente | `fetchDomicilios`, `createDomicilio` |
| `pedidos` | `pedidos` del cliente | `fetchPedidos`, `createPedido` (checkout), `cancelarPedido` |
| `pagos` | `pagos` (los propios o, para el ADMIN, todos) y `pagoActual` (pantalla de estado) | `fetchPagos`, `fetchPagoById`, `createPago`, `updateEstadoPago` |
| `subpedidos` | `subpedidos` del chef (Pedidos recibidos, dashboard y globito del Header) | `fetchSubpedidosChef`, `updateEstadoSubpedido` |
| `usuarios` | `miUsuario`, `usuarios` y `usuarioActual` (ADMIN) | `fetchMiUsuario`, `updateMiUsuario`, `updatePassword`, `fetchUsuarios`, `fetchUsuarioById`, `createUsuario`, `updateUsuario`, `updateRolUsuario` |
| `avisos` | `aviso` (el Toast: `{ texto, tipo }` o `null`), `visible` e `id` | sin thunks: reducers `mostrarAviso` y `cerrarAviso` |
| `favoritos` | `favoritos` (los platos guardados por el cliente) | `fetchFavoritos`, `addFavorito`, `deleteFavorito` |

Todo el acceso al backend está en estos slices. Salvo `avisos`, cada uno tiene `loading` y `error` globales y los nombres del dominio (no `items`, clase del 24/11). Un slice por funcionalidad, no por tipo de usuario: el rol lo resuelve el JWT. `misPlatos` está aparte de `platos` porque es otra funcionalidad (gestionar publicaciones, con token y escrituras) y no la lectura del catálogo.

## 2. Recorrido de un GET (el catálogo)

1. `Catalogo` hace `dispatch(fetchPlatos(filtros))` en un `useEffect`.
2. El thunk (`createAsyncThunk` + Axios) pide `GET /platos` con los filtros en `params`. Ruta pública: sin token.
3. El slice pasa por `pending` (`loading = true`), `fulfilled` (`platos = action.payload`) o `rejected` (`error = action.error.message`).
4. La vista lee `{ platos, loading, error }` con `useSelector` y dibuja cargando, error, vacío o datos.

## 3. Recorrido de un POST, PUT y DELETE (categorías, solo ADMIN)

- **Dónde:** `CategoriasPanel` y `CategoriaEditDialog` se conectan al store, como `PostForm` y `EditPostForm`; `Admin` pide la lista.
- **Crear:** el formulario hace `dispatch(createCategoria({ description, token }))` y se cierra al instante, sin `.then`, `await` ni `.unwrap()`. El backend devuelve solo la categoría creada y el reducer hace `state.categorias = [...state.categorias, action.payload]`. **Sin otro GET.**
- **Editar:** `updateCategoria` devuelve la categoría editada; el reducer busca con `findIndex` por id y, si da distinto de `-1`, la reemplaza.
- **Borrar:** `deleteCategoria` devuelve el id (el backend responde `data: null`); el reducer hace `filter`.
- **Errores:** las escrituras no tocan `loading` (la lista no desaparece mientras se guarda). Su error va en `errorEscritura`; `CategoriasPanel` lo traduce a un texto fijo según el código (409, 403, 404) y lo muestra en un `Alert`. El 409 cambia según la operación (nombre repetido o categoría asignada a un plato): el panel recuerda cuál fue la última en un `useState`. Un 401 lo detecta un efecto de `Admin` y cierra la sesión.

## 3 bis. Recorrido de la cesta (solo CLIENTE)

- **Cargar:** al ingresar, un efecto de `App` hace `dispatch(fetchCarrito({ token }))`. `Header`, `Carrito` y `Checkout` leen `state.carrito` con `useSelector`.
- **Agregar y cambiar cantidad:** el backend devuelve la cesta entera, así que `fulfilled` hace `state.carrito = action.payload`. No pisa nada, porque la respuesta es el estado completo (en categorías devuelve un solo elemento y por eso se usa spread).
- **Quitar:** el backend responde `data: null`; el reducer hace `filter` por id y recalcula el total con `reduce`.
- **Vaciar y checkout:** `clearCarrito` deja la cesta sin ítems. El checkout ya la vacía en el backend, así que se despacha `carritoVaciado` (acción síncrona) sin pedir nada.
- **Cerrar sesión:** el slice escucha `logout` y vuelve a `initialState`.
- **Errores:** sin `rejectWithValue`; `App` traduce el código (400 y 409: sin stock o plato no disponible; 403; 404; sin conexión) y un 401 cierra la sesión y manda a `/ingreso`.

## 3 ter. Escrituras que esperan el resultado

- **Checkout:** `createPedido` y, con el id del pedido, `createPago`.
- **Publicar un plato:** `createPlato` o `updatePlato`, después `uploadImagenPlato` de a una (en fila, con `reduce`) y, si hacía falta, un `updatePlato` final para publicar.
- **Presentación del chef:** `createChefProfile` o `updateChefProfile` y después `updateFotoChef`.
- **Reseña, datos y contraseña:** el diálogo o el formulario necesitan saber si salió bien para cerrar o mostrar el error junto al campo.
- Se lee `resultado.error` y `resultado.payload`. Sin `.unwrap()` ni `await`.
- **Archivos:** el thunk arma un `FormData` con el campo `file`; no se escribe el `Content-Type`.
- **El resto de las escrituras** hace `dispatch` y cierra el diálogo o el formulario, sin esperar.

## 3 quater. Favoritos (solo CLIENTE)

- **Cargar:** `App` hace `dispatch(fetchFavoritos({ token }))` al ingresar, como la cesta, porque el corazón está en varias vistas. `Mis favoritos` los vuelve a pedir cada vez que se abre.
- **Guardar:** el backend devuelve solo ese plato y el reducer hace `[...state.favoritos, action.payload]`.
- **Quitar:** responde `data: null`; el thunk devuelve el id y el reducer hace `filter`.
- **Errores:** un efecto de `App` mira `error` y `errorEscritura`: avisa con un texto según el código y, ante un 401, cierra la sesión.

## 4. Por qué no hay Redux Persist ni `localStorage`

- La profesora prohibió `localStorage` en esta entrega (por criterio del equipo, tampoco `sessionStorage` ni cookies).
- El JWT vive solo en `state.auth` y **se pierde al recargar (F5)**: hay que volver a ingresar. Está decidido y documentado (decisión #13).
- No se instaló `redux-persist` porque guardaría el token en un storage del navegador.

## 5. Respuestas cortas a preguntas probables

- **¿Por qué Redux y no props?** Porque los datos del backend se usan en muchas vistas; el store los comparte sin pasarlos de padre a hijo.
- **¿Qué hace `createAsyncThunk`?** Genera las acciones `pending`, `fulfilled` y `rejected` de un pedido asíncrono; el slice las escucha en `extraReducers`.
- **¿Dónde está Axios?** Solo dentro de los slices. No queda ningún `fetch`.
- **¿Por qué no hay `try/catch`?** Estilo de la profesora. Solo `login` y `register` lo usan, con `rejectWithValue`, para mostrar el mensaje del backend (credenciales inválidas, usuario duplicado).
- **¿Cómo se actualiza la lista sin volver a pedirla?** Con lo que devuelve el backend en `fulfilled`: spread, `findIndex` o `filter`.
- **¿Cómo se muestran los errores sin `rejectWithValue`?** El thunk solo guarda `"Request failed with status code 409"`; cada vista traduce el código a un texto en español. Se pierde el mensaje exacto del backend.
- **¿Qué pasa con un 401?** Se cierra la sesión (`logout`) y se va a `/ingreso`. Lo detecta un efecto en la vista que mira `error` y `errorEscritura` del slice; en la cesta, la reseña y su borrado desde el detalle se mira el resultado del `dispatch`; en `/admin`, el borrado de reseñas también lo detecta un efecto de la vista. El `Header` no lo maneja.
- **¿Por qué los slices privados escuchan el ingreso además de `logout`?** Un pedido que respondía después del `logout` dejaba un 401 viejo guardado y cerraba la sesión siguiente. Por eso se vacían con `logout`, `login.fulfilled` y `register.fulfilled`.
- **¿Cómo vuelve el usuario después del login?** `Ingreso` y `Registro` leen `isAuthenticated`; un efecto navega a `location.state.from` (o `/`) con `replace`.
- **¿Qué sigue sin Redux?** El estado de la interfaz de una sola pantalla: formularios, diálogos, pestañas y filtros.
- **¿Por qué el aviso (Toast) sí está en Redux?** Lo dispara cualquier vista y lo dibuja `App`: con `avisosSlice` no hace falta pasar una función por props. Son reducers síncronos, como `logout`. No se vacía al cerrar sesión, porque «Cerraste sesión» se muestra justo después.
- **¿Por qué `errorEscritura` aparte de `error`?** Varias vistas ocultan la lista cuando `error` no es `null`; un borrado fallido no debe hacerla desaparecer.
- **¿Por qué `usuarios` tiene `loadingDetalle`?** Con un solo `loading`, abrir un usuario tapaba toda la vista de administración y cerraba el diálogo.
- **¿Cómo se cierra solo el aviso?** Un efecto de `App` arranca un `setTimeout` de 5 segundos cada vez que aparece uno y lo cancela con la función de limpieza si llega otro o se toca «Cerrar».
- **¿Qué pasa con los datos de la tarjeta?** El pago es simulado: `PagoForm` valida el formato y los guarda solo en su `useState`. Al backend va el medio de pago, el pedido y `confirmarTarjeta`.
- **¿Por qué quedan `.then` después de `dispatch`?** La regla es no usarlos. Quedan donde el paso siguiente depende del resultado (ver 3 ter), en la cesta, en el borrado de reseñas y en el aviso de pedidos por atender del `Header`.
- **¿Cómo se entera la sesión de un cambio de perfil?** `authSlice` escucha `updateMiUsuario.fulfilled` y actualiza el nombre del `Header`.
- **¿Qué componentes se conectan al store?** Los que leen datos o escriben, como `PostForm` y `PostList` de la demo: los paneles y diálogos de `/admin` (la vista solo pide las listas, muestra las pestañas y cierra la sesión ante un 401) y los tres formularios de Mi perfil. Los de presentación pura reciben props.
- **¿Por qué hay tres listas de reseñas?** Con un solo array, una vista podía mostrar lo que había cargado otra. Cada GET escribe en la suya y `deleteResena` saca el id de las tres.
- **¿Por qué el perfil del chef pide dos listas?** Muestra las reseñas del chef y, en cada tarjeta, las estrellas, que `PlatoRating` calcula con todas. Las del chef tienen `loadingChef` y `errorChef` para que la respuesta de una no apague la carga de la otra.
- **¿Por qué `authSlice` separado de usuarios?** La sesión (quién está logueado, token, rol) no es la entidad usuarios del panel Admin.
- **¿Cómo se verificó?** En el navegador, la mayoría de los flujos contra el backend real. Con un backend simulado: `/admin` (usuarios, pagos, categorías y reseñas, también después de conectar sus componentes al store), reseñar y avanzar un pedido. **Falta repetirlos con el real y mirar las acciones en Redux DevTools** (`@@INIT`, `<dominio>/<accion>/pending` y `/fulfilled` o `/rejected`).

## 6. Preguntas para la profesora (consulta del lunes)

1. ¿Podemos usar **Redux Persist** aunque guarde el token en `localStorage`?
2. ¿Está bien mostrar los **errores de las escrituras** traduciendo el código de Axios, sin `rejectWithValue`?
3. ¿Está bien leer el resultado del `dispatch` en un **`.then`** cuando el paso siguiente depende de él (pago después del pedido, fotos después del plato)?
4. ¿Se acepta un campo `errorEscritura` aparte del `error` global, para que una escritura fallida no oculte la lista?
5. ¿Alcanza con un `authSlice` separado, o prefiere el token dentro de un slice de usuario?
6. ¿Está bien tener un `misPlatosSlice` aparte para las publicaciones del chef, o va todo en `platosSlice`?

> El lunes 30/11 es también la fecha de entrega: conviene mandarle las preguntas por mail antes.
