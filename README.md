# Appetitos — Front-End

Appetitos es un e-commerce gastronómico de venta de comida, desarrollado como proyecto Full Stack para la materia **Aplicaciones Interactivas**. Su propuesta es **«De todos para todos»**.

Este repositorio corresponde al **Front-End de Appetitos**, construido con **React + Vite**. Transforma los prototipos visuales generados con **Google Stitch** en una aplicación web funcional, con componentes reutilizables, conectada al backend desarrollado en **Spring Boot** (otro repositorio).

## Tecnologías

- **React:** construcción de la interfaz mediante componentes reutilizables.
- **Vite:** entorno de desarrollo y generación de la aplicación para producción.
- **React Router:** navegación entre vistas y rutas protegidas por rol.
- **Tailwind CSS 3:** única librería de estilos, con los tokens de diseño de Appetitos.
- **Redux Toolkit y React-Redux:** estado global de la sesión, los GET públicos, el CRUD de categorías y la cesta (3.ª entrega).
- **Axios:** llamadas a la API de lo que vive en Redux, solo dentro de los slices.
- **fetch nativo:** el resto de las llamadas (escrituras y GET privados), como en la 2.ª entrega.
- **ESLint:** revisión estática del código.

Solo se usa JavaScript (archivos `.jsx`).

## Qué se puede hacer

La app tiene tres tipos de cuenta, cada uno con su propio recorrido:

- **Cliente:** explora el catálogo (con filtros), mira el detalle de un plato, arma su cesta, elige un domicilio y confirma el pedido, lo paga, sigue su estado y deja una reseña cuando se lo entregan.
- **Chef:** publica, edita, pausa y elimina sus platos (con imágenes por URL o subidas desde su equipo), maneja su stock y sus descuentos, y avanza los pedidos que le tocan (Recibido, Cocinando, En camino, Entregado).
- **Administrador:** aprueba o rechaza los pagos de los clientes, crea cuentas con el rol que quiera, edita el nombre, el apellido, el correo y el rol de cualquier usuario, y crea, edita y elimina las categorías de los platos.

Las tres cuentas pueden ver y editar sus propios datos y cambiar su contraseña en **Mi perfil** (haciendo clic en su nombre del Header).

Un pedido no sale de «Pendiente de confirmación» hasta que el cliente lo paga y un administrador aprueba ese pago; recién entonces el chef puede empezar a prepararlo.

## Rutas

| Ruta                 | Vista                                        | Acceso  |
| -------------------- | -------------------------------------------- | ------- |
| `/`                  | Inicio                                       | Público |
| `/catalogo`          | Catálogo de platos                           | Público |
| `/plato/:id`         | Detalle del plato y sus reseñas              | Público |
| `/ingreso`           | Ingreso (login)                              | Público |
| `/registro`          | Registro (cliente o chef)                    | Público |
| `/cesta`             | Cesta                                        | Cliente |
| `/checkout`          | Elegir domicilio y confirmar el pedido       | Cliente |
| `/pedidos`           | Mis pedidos: seguimiento, pago y reseñas     | Cliente |
| `/mis-publicaciones` | Platos del chef: stock, descuento, eliminar  | Chef    |
| `/publicar`          | Publicar un plato nuevo                      | Chef    |
| `/publicar/:id`      | Editar un plato                              | Chef    |
| `/pedidos-recibidos` | Pedidos que le tocan al chef                 | Chef    |
| `/admin`             | Administración de pagos, usuarios y categorías | Admin |
| `/perfil`            | Mi perfil: ver y editar nombre, apellido y correo | Cliente, Chef, Admin |
| cualquier otra       | Página no encontrada (404)                   | Público |

`/ingreso` y `/registro` se muestran a pantalla completa, sin Header ni Footer. Las rutas privadas redirigen a `/ingreso` si no hay sesión, y al inicio si el rol no corresponde.

## Estructura de `src/`

- `views/`: una vista por pantalla; tiene el estado y las llamadas a la API.
- `components/`: piezas de interfaz reutilizables (Header, PlatoCard, Dialog, etc.), ordenadas en subcarpetas por dominio: `comunes/`, `layout/`, `platos/`, `cesta/`, `pedidos/`, `chef/`, `auth/` y `admin/`. Solo reciben props y avisan hacia arriba: no hacen llamadas a la API.
- `components/Redux/`: el store y un slice por dominio (ver la sección siguiente). Es la única parte que usa Axios.
- `App.jsx` y `main.jsx`: punto de entrada. `main.jsx` envuelve la app con `Provider` (Redux) y `BrowserRouter`; `App.jsx` define las rutas, tiene los handlers de la cesta (despachan los thunks) y guarda el aviso (Toast).

## Redux (3.ª entrega)

Redux Toolkit maneja la sesión, los GET públicos, el CRUD de categorías y la cesta del cliente. Cada slice está en `src/components/Redux/` con sus thunks (`createAsyncThunk` + Axios) y guarda la lista con el nombre del dominio (`platos`, `categorias`, etc.), más `loading` y `error` globales. El store (`store.js`) los junta con `configureStore` y `main.jsx` lo reparte con `Provider`.

| Slice (`state.<clave>`) | Qué guarda | Thunks |
| ----------------------- | ---------- | ------ |
| `auth` | Sesión: `user`, `token`, `isAuthenticated`, `loading`, `error` | `login`, `register` y el reducer `logout` |
| `platos` | `platos` (con filtros), `platoActual` (detalle) y `recomendado` (portada) | `fetchPlatos`, `fetchPlatoById`, `fetchPlatoRecomendado` |
| `categorias` | `categorias` y `errorEscritura` | `fetchCategorias`, `createCategoria`, `updateCategoria`, `deleteCategoria` |
| `ingredientes` | `ingredientes` para armar un plato | `fetchIngredientes` |
| `resenas` | `resenas` de un plato, de un chef o todas, y `errorEscritura` | `fetchResenasByPlato`, `fetchResenasByChef`, `fetchResenas`, `deleteResena` |
| `subpedidos` | `subpedidos` del chef (dashboard y globito del Header) | `fetchSubpedidosChef` |
| `carrito` | `carrito` (`id`, `items`, `totalEstimado`) y `errorEscritura` | `fetchCarrito`, `addItemCarrito`, `updateItemCarrito`, `deleteItemCarrito`, `clearCarrito` y el reducer `carritoVaciado` |

**Recorrido de un GET** (por ejemplo, el catálogo): la vista hace `dispatch(fetchPlatos(filtros))` en un `useEffect` → el thunk pide `GET /platos` con Axios → el slice pasa por `pending` (`loading = true`), `fulfilled` (`platos = action.payload`) o `rejected` (`error`) → la vista lee `{ platos, loading, error }` con `useSelector`. Las rutas públicas no mandan token.

**Recorrido de una escritura** (categorías, solo ADMIN): el formulario hace `dispatch(createCategoria({ description, token }))` y se cierra al instante, sin esperar el resultado → el thunk hace el `POST` → en `fulfilled` el slice agrega la categoría devuelta (`[...state.categorias, action.payload]`). Editar usa `findIndex` y reemplaza; borrar usa `filter` con el id que devuelve el thunk. Nunca se vuelve a pedir la lista. Las escrituras no tocan `loading` (la lista no desaparece mientras se guarda): su error va en `errorEscritura`, que `Admin` traduce a un texto fijo según el código (409, que distingue nombre repetido de categoría asignada; 403; 404) y muestra arriba de la lista. Un 401 cierra la sesión.

**Recorrido de la cesta** (solo CLIENTE): al ingresar, `App` despacha `fetchCarrito`; `Header`, `Carrito` y `Checkout` leen `state.carrito` con `useSelector`. Agregar y cambiar cantidad reemplazan la cesta con la que devuelve el backend; quitar usa `filter` y recalcula el total; vaciar la deja sin ítems. Después del checkout se despacha `carritoVaciado`, y al cerrar sesión el slice vuelve a su estado inicial. `App` lee el resultado de cada `dispatch` en un `.then` para mostrar el aviso o el error (texto fijo según el código). Ninguna escritura vuelve a pedir `GET /carrito`.

Todavía **no** están en Redux y siguen con `fetch` en la vista: las escrituras de todo lo que no sea categorías, reseñas y cesta (POST, PUT, PATCH y DELETE) y los GET privados (pedidos, pagos, domicilios, perfil, administración de pagos y usuarios, y perfiles de chef).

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

El login guarda el token JWT solo en el store de Redux (`state.auth`), sin `localStorage`, `sessionStorage` ni cookies. **Al recargar la página (F5) la sesión se pierde** y hay que volver a ingresar. Las rutas privadas mandan el token en `Authorization: Bearer`, y las públicas no lo mandan. Si el backend responde 401 en un pedido privado, se despacha `logout` y se manda a `/ingreso`, aunque la acción se haya hecho desde una página pública. «Salir» también vacía la cesta.

## Limitaciones conocidas del backend

Cosas que hoy dependen del backend:

- La API no tiene el origen ni la distancia de cada ingrediente que mostraba el diseño (marcado como `TODO(backend)` en el código).
- Las imágenes de platos subidas por archivo no se borran del disco del backend al quitarlas o eliminar el plato, y no hay límite de imágenes por plato.
- El administrador inicial solo se crea si el backend arranca con las variables `ADMIN_USERNAME` y `ADMIN_PASSWORD` (ver [ENDPOINTS-CAMBIOS.md](ENDPOINTS-CAMBIOS.md)).

## Integrantes del grupo

- Daniel Vidal.
- Martin Garcia Kurilkowich.
- Nehuen Zaloaga.
