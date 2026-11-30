# Appetitos — Front-End

Appetitos es un e-commerce gastronómico de venta de comida, desarrollado como proyecto Full Stack para la materia **Aplicaciones Interactivas**. Su propuesta es **«De todos para todos»**.

Este repositorio corresponde al **Front-End de Appetitos**, construido con **React + Vite**. Transforma los prototipos visuales generados con **Google Stitch** en una aplicación web funcional, con componentes reutilizables, conectada al backend desarrollado en **Spring Boot** (otro repositorio).

## Tecnologías

- **React:** construcción de la interfaz mediante componentes reutilizables.
- **Vite:** entorno de desarrollo y generación de la aplicación para producción.
- **React Router:** navegación entre vistas y rutas protegidas por rol.
- **Tailwind CSS 3:** única librería de estilos, con los tokens de diseño de Appetitos.
- **Redux Toolkit y React-Redux:** estado global de la sesión y de todos los datos que vienen del backend (3.ª entrega).
- **Axios:** todas las llamadas a la API, solo dentro de los slices.
- **ESLint:** revisión estática del código.

Solo se usa JavaScript (archivos `.jsx`).

## Qué se puede hacer

La app tiene tres tipos de cuenta, cada uno con su propio recorrido:

- **Cliente:** explora el catálogo (con filtros), mira el detalle de un plato, arma su cesta, elige un domicilio y confirma el pedido, lo paga, sigue su estado y deja una reseña cuando se lo entregan. Puede guardar platos como favoritos.
- **Chef:** publica, edita, pausa y elimina sus platos (con imágenes por URL o subidas desde su equipo), maneja su stock y sus descuentos, y avanza los pedidos que le tocan (Recibido, Cocinando, En camino, Entregado).
- **Administrador:** aprueba o rechaza los pagos de los clientes, crea cuentas con el rol que quiera, edita el nombre, el apellido, el correo y el rol de cualquier usuario, crea, edita y elimina las categorías de los platos y modera las reseñas.

Las tres cuentas pueden ver y editar sus propios datos y cambiar su contraseña en **Mi perfil** (haciendo clic en su nombre del Header).

Un pedido no sale de «Pendiente de confirmación» hasta que su pago queda aprobado: con tarjeta de crédito o débito la aprobación es simulada y sale al confirmar el formulario; con transferencia o efectivo la hace un administrador. Recién entonces el chef puede empezar a prepararlo. Los datos de la tarjeta no se envían ni se guardan.

## Rutas

| Ruta                 | Vista                                        | Acceso  |
| -------------------- | -------------------------------------------- | ------- |
| `/`                  | Inicio                                       | Público |
| `/catalogo`          | Catálogo de platos                           | Público |
| `/plato/:id`         | Detalle del plato y sus reseñas              | Público |
| `/chef/:userId`      | Perfil público del chef                      | Público |
| `/ingreso`           | Ingreso (login)                              | Público |
| `/registro`          | Registro (cliente o chef)                    | Público |
| `/cesta`             | Cesta                                        | Cliente |
| `/checkout`          | Elegir domicilio y confirmar el pedido       | Cliente |
| `/pedidos`           | Mis pedidos: seguimiento, pago y reseñas     | Cliente |
| `/favoritos` | Mis favoritos: los platos guardados con el corazón | Cliente |
| `/pedidos/pago/:pagoId` | Estado de un pago | Cliente |
| `/mis-publicaciones` | Platos del chef: stock, descuento, eliminar  | Chef    |
| `/publicar`          | Publicar un plato nuevo                      | Chef    |
| `/publicar/:id`      | Editar un plato                              | Chef    |
| `/pedidos-recibidos` | Pedidos que le tocan al chef                 | Chef    |
| `/dashboard`         | Mis ventas: números y platos más vendidos    | Chef    |
| `/admin`             | Administración de pagos, usuarios, categorías y reseñas | Admin |
| `/perfil`            | Mi perfil: ver y editar nombre, apellido y correo | Cliente, Chef, Admin |
| cualquier otra       | Página no encontrada (404)                   | Público |

`/ingreso` y `/registro` se muestran a pantalla completa, sin Header ni Footer. Las rutas privadas redirigen a `/ingreso` si no hay sesión, y al inicio si el rol no corresponde.

## Estructura de `src/`

- `views/`: una vista por pantalla; despacha los thunks, lee el store y guarda solo el estado de la interfaz que es suyo (pestañas, filtros y, donde no hay un componente aparte, formularios y diálogos).
- `components/`: piezas de interfaz reutilizables (Header, PlatoCard, Dialog, etc.), ordenadas en subcarpetas por dominio: `comunes/`, `layout/`, `platos/`, `cesta/`, `pedidos/`, `chef/`, `auth/` y `admin/`. Los de presentación reciben props y avisan hacia arriba; algunos, como los paneles y diálogos de `admin/` o los formularios de la cuenta, se conectan al store con `useSelector` y `useDispatch`. Ninguno usa Axios.
- `components/Redux/`: el store y un slice por dominio (ver la sección siguiente). Es la única parte que usa Axios.
- `App.jsx` y `main.jsx`: punto de entrada. `main.jsx` envuelve la app con `Provider` (Redux) y `BrowserRouter`; `App.jsx` define las rutas, tiene los handlers de la cesta (despachan los thunks), cierra la sesión vencida y dibuja el aviso (Toast) que guarda el store.

## Redux (3.ª entrega)

Todo el acceso al backend pasa por Redux Toolkit: no queda ningún `fetch` y Axios se usa solo dentro de los slices. Cada slice está en `src/components/Redux/` con sus thunks (`createAsyncThunk` + Axios) y guarda los datos con el nombre del dominio (`platos`, `categorias`, etc.), más `loading` y `error`. Los que escriben suman `errorEscritura`. La excepción es `avisos`, que solo guarda estado de la interfaz. El store (`store.js`) los junta con `configureStore` y `main.jsx` lo reparte con `Provider`.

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

**Recorrido de un GET** (por ejemplo, el catálogo): la vista hace `dispatch(fetchPlatos(filtros))` en un `useEffect` → el thunk pide `GET /platos` con Axios → el slice pasa por `pending` (`loading = true`), `fulfilled` (`platos = action.payload`) o `rejected` (`error`) → la vista lee `{ platos, loading, error }` con `useSelector`. Las rutas públicas no mandan token; las privadas lo reciben en el argumento del thunk.

**Recorrido de una escritura:** el handler hace `dispatch(...)` → el thunk llama al backend → en `fulfilled` el slice actualiza los datos con lo que devuelve el backend (crear: `[...state.x, action.payload]`; editar: `findIndex`; borrar: `filter`). Nunca se vuelve a pedir la lista. Las escrituras no tocan `loading`: su error va en `errorEscritura` y la vista lo traduce a un texto fijo según el código. Un 401 cierra la sesión.

**Cuándo se espera el resultado** (`.then` después de `dispatch`): solo cuando el paso siguiente depende de él. Checkout → pago; guardar un plato → subir sus fotos → publicar; presentación del chef → foto; el diálogo de reseña (queda abierto si la rechazan); datos y contraseña de Mi perfil; la cesta (avisos y «Volver a pedir»); el borrado de reseñas (`ResenasPanel` y detalle del plato) y el aviso de pedidos por atender del Header.

**Subida de archivos:** el thunk arma un `FormData` con el campo `file` y lo manda con Axios sin escribir el `Content-Type`.

## Ejecución local

Este repositorio es solo el Front-End: **necesita el backend corriendo** para funcionar.

1. **Backend:** levantar el proyecto Spring Boot (con su base de datos MySQL) en `http://localhost:4002`. Su contrato está en [ENDPOINTS.md](ENDPOINTS.md).
2. **Variables de entorno:** copiar `.env.example` como `.env` (no se sube al repositorio). Por defecto apunta a `http://localhost:4002`:

   ```bash
   cp .env.example .env        # en Windows (cmd): copy .env.example .env
   ```

3. **Instalar y ejecutar**, con Node.js y npm instalados, desde la raíz del proyecto:

   ```bash
   npm install
   npm run dev
   ```

4. Abrir **`http://localhost:5173`**. El backend solo permite pedidos desde ese origen (CORS): si Vite usa otro puerto porque el 5173 está ocupado, la app no va a poder conectarse. En ese caso hay que cerrar el otro servidor.

Si cambiás el `.env`, reiniciá `npm run dev`.

### Otros comandos

```bash
npm run build    # Genera la versión de producción
npm run preview  # Permite previsualizar la versión generada
npm run lint     # Revisa el código con ESLint
```

## Sesión

El login guarda el token JWT solo en el store de Redux (`state.auth`), sin `localStorage`, `sessionStorage` ni cookies. **Al recargar la página (F5) la sesión se pierde** y hay que volver a ingresar. Las rutas privadas mandan el token en `Authorization: Bearer`, y las públicas no lo mandan. Si el backend responde 401 en un pedido privado, se despacha `logout` y se manda a `/ingreso`, aunque la acción se haya hecho desde una página pública. Al cerrar sesión (y otra vez al ingresar) se vacían los datos privados del store.

## Limitaciones conocidas del backend

Cosas que hoy dependen del backend:

- La API no tiene el origen ni la distancia de cada ingrediente que mostraba el diseño (marcado como `TODO(backend)` en el código).
- Las imágenes de platos subidas por archivo no se borran del disco del backend al quitarlas o eliminar el plato, y no hay límite de imágenes por plato.
- El administrador inicial solo se crea si el backend arranca con las variables `ADMIN_USERNAME` y `ADMIN_PASSWORD` (ver [ENDPOINTS-CAMBIOS.md](ENDPOINTS-CAMBIOS.md)).

## Integrantes del grupo

- Daniel Vidal.
- Martin Garcia Kurilkowich.
- Nehuen Zaloaga.
