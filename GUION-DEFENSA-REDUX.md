# Guion de defensa: Redux en Appetitos (3.ª entrega)

## 1. Estructura del store

`main.jsx` envuelve la app con `<Provider store={store}>`. `store.js` junta los slices con `configureStore`. Todo vive en `src/components/Redux/` (carpeta plana, como la demo de la profesora).

| `state.<clave>` | Guarda | Thunks |
| --- | --- | --- |
| `auth` | `user`, `token`, `isAuthenticated`, `loading`, `error` | `login`, `register`, reducer `logout` |
| `platos` | `platos`, `platoActual`, `recomendado` | `fetchPlatos`, `fetchPlatoById`, `fetchPlatoRecomendado` |
| `categorias` | `categorias`, `errorEscritura` | `fetchCategorias`, `createCategoria`, `updateCategoria`, `deleteCategoria` |
| `ingredientes` | `ingredientes` | `fetchIngredientes` |
| `resenas` | `resenas`, `errorEscritura` | `fetchResenasByPlato`, `fetchResenasByChef`, `fetchResenas`, `deleteResena` |
| `subpedidos` | `subpedidos` del chef | `fetchSubpedidosChef` |
| `carrito` | `carrito` (`id`, `items`, `totalEstimado`), `errorEscritura` | `fetchCarrito`, `addItemCarrito`, `updateItemCarrito`, `deleteItemCarrito`, `clearCarrito`, reducer `carritoVaciado` |

Cada slice tiene `loading` y `error` globales y los nombres del dominio (no `items`, clase del 24/11). Un slice por funcionalidad, no por tipo de usuario: el rol lo resuelve el JWT.

## 2. Recorrido de un GET (el catálogo)

1. `Catalogo` hace `dispatch(fetchPlatos(filtros))` en un `useEffect`.
2. El thunk (`createAsyncThunk` + Axios) pide `GET /platos` con los filtros en `params`. Ruta pública: sin token.
3. El slice pasa por `pending` (`loading = true`), `fulfilled` (`platos = action.payload`) o `rejected` (`error = action.error.message`).
4. La vista lee `{ platos, loading, error }` con `useSelector` y dibuja cargando, error, vacío o datos.

## 3. Recorrido de un POST, PUT y DELETE (categorías, solo ADMIN)

- **Crear:** el formulario hace `dispatch(createCategoria({ description, token }))` y se cierra al instante, sin `.then`, `await` ni `.unwrap()`. El backend devuelve solo la categoría creada y el reducer hace `state.categorias = [...state.categorias, action.payload]`. **Sin otro GET.**
- **Editar:** `updateCategoria` devuelve la categoría editada; el reducer busca con `findIndex` por id y, si da distinto de `-1`, la reemplaza.
- **Borrar:** `deleteCategoria` devuelve el id (el backend responde `data: null`); el reducer hace `filter`.
- **Errores:** las escrituras no tocan `loading` (la lista no desaparece mientras se guarda). Su error va en `errorEscritura`; `Admin` lo traduce a un texto fijo según el código (409, 403, 404) y lo muestra en un `Alert`. El 409 cambia según la operación (nombre repetido o categoría asignada a un plato): la vista recuerda cuál fue la última en un `useState`. Un 401 lo detecta un efecto y cierra la sesión.

## 3 bis. Recorrido de la cesta (solo CLIENTE)

- **Cargar:** al ingresar, un efecto de `App` hace `dispatch(fetchCarrito({ token }))`. `Header`, `Carrito` y `Checkout` leen `state.carrito` con `useSelector`.
- **Agregar y cambiar cantidad:** el backend devuelve la cesta entera, así que `fulfilled` hace `state.carrito = action.payload`. No pisa nada, porque la respuesta es el estado completo (en categorías devuelve un solo elemento y por eso se usa spread).
- **Quitar:** el backend responde `data: null`; el reducer hace `filter` por id y recalcula el total con `reduce`.
- **Vaciar y checkout:** `clearCarrito` deja la cesta sin ítems. El checkout ya la vacía en el backend, así que se despacha `carritoVaciado` (acción síncrona) sin pedir nada.
- **Cerrar sesión:** el slice escucha `logout` y vuelve a `initialState`.
- **Errores:** sin `rejectWithValue`; `App` traduce el código (400 y 409: sin stock o plato no disponible; 403; 404; sin conexión) y un 401 cierra la sesión y manda a `/ingreso`.

## 4. Por qué no hay Redux Persist ni `localStorage`

- La profesora prohibió `localStorage` en esta entrega (por criterio del equipo, tampoco `sessionStorage` ni cookies).
- El JWT vive solo en `state.auth` y **se pierde al recargar (F5)**: hay que volver a ingresar. Está decidido y documentado (decisión #13).
- No se instaló `redux-persist` porque guardaría el token en un storage del navegador.

## 5. Respuestas cortas a preguntas probables

- **¿Por qué Redux y no props?** Porque la sesión, los platos y las categorías se usan en muchas vistas; el store los comparte sin pasarlos de padre a hijo.
- **¿Qué hace `createAsyncThunk`?** Genera las acciones `pending`, `fulfilled` y `rejected` de un pedido asíncrono; el slice las escucha en `extraReducers`.
- **¿Dónde está Axios?** Solo dentro de los slices. Ningún componente hace `fetch` ni `axios` en lo migrado.
- **¿Por qué no hay `try/catch`?** Estilo de la profesora. Solo `login` y `register` lo usan, con `rejectWithValue`, para mostrar el mensaje del backend (credenciales inválidas, usuario duplicado).
- **¿Cómo se actualiza la lista sin volver a pedirla?** Con lo que devuelve el backend en `fulfilled`: spread, `findIndex` o `filter`.
- **¿Qué pasa con un 401?** Se despacha `logout` y se manda a `/ingreso`. Lo resuelve un efecto en `Admin` (categorías) y en `Dashboard`; en la cesta, `App` al leer el resultado del `dispatch`. El `Header` no lo maneja.
- **¿Cómo vuelve el usuario después del login?** `Ingreso` y `Registro` leen `isAuthenticated`; un efecto navega a `location.state.from` (o `/`) con `replace`.
- **¿Qué sigue sin Redux?** Los avisos (Toast), las escrituras que no son de categorías, reseñas ni cesta (incluido el checkout, que crea la orden de compra), los perfiles de chef (GET público, lo piden `Inicio`, `DetallePlato` y `PerfilChef` con `fetch`) y los GET privados (pedidos, pagos, domicilios, perfil, usuarios).
- **¿Por qué la orden de compra no está en Redux?** Priorizamos la cesta. `Checkout`, `MisPedidos` y los pagos siguen con `fetch` y `useState`; sería el próximo slice.
- **¿Por qué `errorEscritura` aparte de `error`?** Varias vistas ocultan la lista cuando `error` no es `null`; un borrado fallido no debe hacerla desaparecer.
- **¿Por qué quedan `.then` después de `dispatch`?** En la cesta, `App` lee `resultado.error` para mostrar el aviso o el error, y "Volver a pedir" lo necesita para agregar los platos de a uno. Además hay 3 anteriores: el Toast de "pedidos por atender" del `Header` (necesita recordar la cantidad anterior sin `useRef`) y los del borrado de reseñas (`Admin` y `DetallePlato`). No encontramos equivalente en el material de la profesora y lo consultamos.
- **¿Por qué `authSlice` separado de usuarios?** La sesión (quién está logueado, token, rol) no es la entidad usuarios del panel Admin.
- **¿Cómo se verificó?** Contra el backend real y con Redux DevTools: `@@INIT`, `<dominio>/<accion>/pending` y `/fulfilled` (o `/rejected`). **La cesta se probó contra el backend real el 29/11; falta mirarla en Redux DevTools.**

## 6. Preguntas para la profesora (consulta del lunes)

1. ¿Podemos usar **Redux Persist** aunque guarde el token en `localStorage`?
2. ¿Cómo manejamos la **redirección después del login** y los **errores de las escrituras** (hoy un efecto navega y la vista traduce el código de Axios) sin `.then` ni `rejectWithValue`?
3. El carrito ya está en Redux: ¿la **orden de compra** (pedidos y pagos) también tiene que estar? ¿Está bien leer el resultado del `dispatch` en un `.then` para mostrar los avisos?
4. ¿Se acepta un campo `errorEscritura` aparte del `error` global, para que una escritura fallida no oculte la lista?
5. ¿Alcanza con un `authSlice` separado, o prefiere el token dentro de un slice de usuario?

> El lunes 30/11 es también la fecha de entrega: conviene mandarle las preguntas por mail antes.
