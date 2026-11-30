// Raíz de la app: define las rutas y los handlers de la cesta y dibuja el Toast; sesión, cesta y aviso viven en Redux.
import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import Toast from './components/comunes/Toast'
import RutaProtegida from './components/auth/RutaProtegida'
import Inicio from './views/Inicio'
import Catalogo from './views/Catalogo'
import Favoritos from './views/Favoritos'
import DetallePlato from './views/DetallePlato'
import PerfilChef from './views/PerfilChef'
import Carrito from './views/Carrito'
import Checkout from './views/Checkout'
import MisPedidos from './views/MisPedidos'
import EstadoPago from './views/EstadoPago'
import MisPublicaciones from './views/MisPublicaciones'
import PublicarPlato from './views/PublicarPlato'
import Ingreso from './views/Ingreso'
import Registro from './views/Registro'
import Admin from './views/Admin'
import Dashboard from './views/Dashboard'
import PedidosRecibidos from './views/PedidosRecibidos'
import Perfil from './views/Perfil'
import NoEncontrado from './views/NoEncontrado'
import { logout } from './components/Redux/authSlice'
import {
  addItemCarrito,
  carritoVaciado,
  clearCarrito,
  deleteItemCarrito,
  fetchCarrito,
  updateItemCarrito,
} from './components/Redux/carritoSlice'
import { cerrarAviso, mostrarAviso } from './components/Redux/avisosSlice'
import { fetchFavoritos } from './components/Redux/favoritosSlice'

// Milisegundos que dura un aviso antes de cerrarse solo.
const DURACION_AVISO = 5000

// Los thunks solo guardan "Request failed with status code 400": se traduce por el código.
const mensajeCarrito = (mensaje) => {
  if (mensaje === 'Network Error') {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  // El backend responde 400 tanto sin stock como con un plato no publicado; un conflicto de stock puede venir como 409.
  if (mensaje.includes('400') || mensaje.includes('409')) {
    return 'No hay stock suficiente o el plato ya no está disponible.'
  }
  if (mensaje.includes('403')) {
    return 'No tenés permisos para modificar esta cesta.'
  }
  if (mensaje.includes('404')) {
    return 'Ese plato ya no está en la cesta o dejó de existir.'
  }
  return 'No pudimos actualizar tu cesta. Intentá de nuevo.'
}

// Igual que en la cesta: se traduce por el código del final del mensaje.
const mensajeFavoritos = (mensaje) => {
  if (mensaje === 'Network Error') {
    return 'No pudimos conectar con el servidor. Revisá que el backend esté funcionando e intentá de nuevo.'
  }
  if (mensaje.includes('409')) {
    return 'El plato ya está en tus favoritos.'
  }
  if (mensaje.includes('404')) {
    return 'El plato dejó de estar disponible o ya no está en tus favoritos.'
  }
  if (mensaje.includes('403')) {
    return 'No tenés permisos para modificar favoritos.'
  }
  return 'No pudimos actualizar tus favoritos. Intentá de nuevo.'
}

function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const dispatch = useDispatch()

  // Sesión del store: user es null sin sesión, o { userId, role, nombre, ... }.
  const { token, user } = useSelector((state) => state.auth)

  // Aviso del Toast: { texto, tipo } (o null si todavía no hubo ninguno), si se ve y su número.
  const { aviso, visible, id: avisoId } = useSelector((state) => state.avisos)

  // Cierra el aviso solo; si llega otro o se cierra antes, se cancela el temporizador anterior.
  useEffect(() => {
    if (!visible) {
      return
    }
    const tiempo = setTimeout(() => dispatch(cerrarAviso()), DURACION_AVISO)
    return () => clearTimeout(tiempo)
  }, [avisoId, visible, dispatch])

  // Cierra la sesión por un 401 (token vencido) y manda a /ingreso, también desde una ruta pública.
  const sesionVencida = () => {
    dispatch(logout()) // carritoSlice escucha el logout y vacía la cesta
    dispatch(mostrarAviso({ texto: 'Tu sesión venció, ingresá de nuevo', tipo: 'error' }))
    // from: para volver acá después de ingresar.
    navigate('/ingreso', { state: { from: location.pathname } })
  }

  // Resultado de una escritura de la cesta: ante un error avisa; si salió bien muestra textoExito (opcional).
  const revisarEscritura = (resultado, textoExito) => {
    if (resultado.error === undefined) {
      if (textoExito !== undefined) {
        dispatch(mostrarAviso({ texto: textoExito, tipo: 'exito' }))
      }
      return
    }
    if (resultado.error.message.includes('401')) {
      sesionVencida()
      return
    }
    dispatch(mostrarAviso({ texto: mensajeCarrito(resultado.error.message), tipo: 'error' }))
  }

  // Agrega un plato a la cesta.
  const agregar = (plato, cantidad) => {
    dispatch(addItemCarrito({ platoId: plato.id, cantidad, token })).then((resultado) =>
      revisarEscritura(resultado, `Agregaste ${plato.nombre} a tu carrito`),
    )
  }

  // Vuelve a pedir un pedido anterior: agrega sus platos de a uno (cada respuesta trae la cesta completa, así que van en
  // fila y no a la vez). Los que no se puedan (sin stock, pausados) se saltean y se nombran en el aviso.
  const volverAPedir = (detalles) => {
    detalles
      .reduce(
        (cadena, detalle) =>
          cadena.then((resumen) =>
            dispatch(addItemCarrito({ platoId: detalle.platoId, cantidad: detalle.cantidad, token })).then(
              (resultado) => {
                if (resultado.error === undefined) {
                  return { ...resumen, agregados: resumen.agregados + 1 }
                }
                // Con la sesión vencida se corta la fila.
                if (resultado.error.message.includes('401')) {
                  throw resultado.error
                }
                return { ...resumen, noDisponibles: [...resumen.noDisponibles, detalle.platoNombre] }
              },
            ),
          ),
        Promise.resolve({ agregados: 0, noDisponibles: [] }),
      )
      .then(({ agregados, noDisponibles }) => {
        if (noDisponibles.length === 0) {
          const texto = `Agregamos ${agregados} ${agregados === 1 ? 'plato' : 'platos'} a tu cesta`
          dispatch(mostrarAviso({ texto, tipo: 'exito' }))
        } else {
          const texto = `Agregamos ${agregados} de ${detalles.length}. Sin stock o no disponibles: ${noDisponibles.join(', ')}`
          dispatch(mostrarAviso({ texto, tipo: agregados === 0 ? 'error' : 'exito' }))
        }
        if (agregados > 0) {
          navigate('/cesta')
        }
      })
      .catch(sesionVencida)
  }

  // Cambia la cantidad de un ítem por su id (PUT): la reemplaza, no suma.
  const cambiarCantidad = (itemId, cantidad) => {
    if (cantidad < 1) {
      return
    }
    dispatch(updateItemCarrito({ itemId, cantidad, token })).then((resultado) => revisarEscritura(resultado))
  }

  // Quita un ítem de la cesta.
  const quitar = (itemId) => {
    dispatch(deleteItemCarrito({ itemId, token })).then((resultado) => revisarEscritura(resultado))
  }

  // Vacía la cesta.
  const vaciar = () => {
    dispatch(clearCarrito({ token })).then((resultado) => revisarEscritura(resultado, 'Vaciaste tu cesta'))
  }

  // Checkout ya creó el pedido y el backend vació la cesta: se limpia la copia del store.
  const pedidoCreado = () => {
    dispatch(carritoVaciado())
  }

  // Carga la cesta cuando se inicia la sesión. Solo el CLIENTE tiene cesta.
  useEffect(() => {
    if (user === null || user.role !== 'CLIENTE') {
      return
    }

    dispatch(fetchCarrito({ token })).then((resultado) => {
      if (resultado.error === undefined) {
        return
      }
      if (resultado.error.message.includes('401')) {
        // Lo mismo que sesionVencida, en línea (esa función no puede ir en las dependencias).
        dispatch(logout())
        dispatch(mostrarAviso({ texto: 'Tu sesión venció, ingresá de nuevo', tipo: 'error' }))
        navigate('/ingreso')
        return
      }
      dispatch(mostrarAviso({ texto: mensajeCarrito(resultado.error.message), tipo: 'error' }))
    })
    // navigate queda afuera: cambia en cada navegación y se volvería a pedir la cesta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token, dispatch])

  // Los favoritos se cargan al iniciar sesión, como la cesta: los corazones están en varias vistas.
  // Depende del rol y no de user: editar el perfil crea un objeto user nuevo y no debe volver a pedir la lista.
  const rolFavoritos = user?.role
  useEffect(() => {
    if (rolFavoritos !== 'CLIENTE') {
      return
    }
    dispatch(fetchFavoritos({ token }))
  }, [rolFavoritos, token, dispatch])

  const { error: errorFavoritos, errorEscritura: errorEscrituraFavoritos } = useSelector((state) => state.favoritos)

  // Un 401 al pedir o cambiar favoritos cierra la sesión; si falla guardar o quitar, se avisa.
  useEffect(() => {
    if ([errorFavoritos, errorEscrituraFavoritos].some((mensaje) => mensaje !== null && mensaje.includes('401'))) {
      sesionVencida()
      return
    }
    if (errorEscrituraFavoritos !== null) {
      dispatch(mostrarAviso({ texto: mensajeFavoritos(errorEscrituraFavoritos), tipo: 'error' }))
    }
    // sesionVencida queda afuera de las dependencias: se crea de nuevo en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorFavoritos, errorEscrituraFavoritos])

  // "Salir": cierra la sesión y va al inicio (sin el navigate, RutaProtegida lo mandaría a /ingreso).
  const salir = () => {
    dispatch(logout())
    dispatch(mostrarAviso({ texto: 'Cerraste sesión', tipo: 'exito' }))
    navigate('/')
  }

  // onAdd de las vistas: sin sesión manda a /ingreso, CHEF y ADMIN no pueden comprar.
  const agregarSegunSesion = (plato, cantidad) => {
    if (user === null) {
      navigate('/ingreso', { state: { from: location.pathname } })
      return
    }
    if (user.role !== 'CLIENTE') {
      dispatch(mostrarAviso({ texto: 'Solo los clientes pueden comprar', tipo: 'error' }))
      return
    }
    agregar(plato, cantidad)
  }

  // Envuelve una vista con RutaProtegida para los roles permitidos.
  const protegida = (roles, vista) => (
    <RutaProtegida rolesPermitidos={roles}>
      {vista}
    </RutaProtegida>
  )

  // Elige qué dibujar: las pantallas de auth ocupan todo y el resto va con Header y Footer.
  const pantalla = () => {
    const esPantallaAuth = location.pathname === '/ingreso' || location.pathname === '/registro'

    if (esPantallaAuth) {
      return (
        <Routes>
          <Route path="/ingreso" element={<Ingreso />} />
          <Route path="/registro" element={<Registro />} />
        </Routes>
      )
    }

    // PublicarPlato sirve para crear y para editar: se arma una vez y se usa en las dos rutas.
    const formularioPlato = protegida(
      ['CHEF'],
      <PublicarPlato onSesionVencida={sesionVencida} />
    )

    return (
      <>
        <a className="skip-link" href="#contenido">Ir al contenido</a>
        <Header onLogout={salir} />
        <main id="contenido" className="mx-auto max-w-shell px-5 py-10 lg:px-12">
          <Routes>
            {/* Públicas */}
            <Route path="/" element={<Inicio onAdd={agregarSegunSesion} />} />
            <Route path="/catalogo" element={<Catalogo onAdd={agregarSegunSesion} />} />
            <Route path="/plato/:id" element={<DetallePlato onAdd={agregarSegunSesion} onSesionVencida={sesionVencida} />} />
            <Route path="/chef/:userId" element={<PerfilChef onAdd={agregarSegunSesion} />} />

            {/* CLIENTE */}
            <Route
              path="/favoritos"
              element={protegida(['CLIENTE'], <Favoritos onAdd={agregarSegunSesion} />)}
            />
            <Route
              path="/cesta"
              element={protegida(
                ['CLIENTE'],
                <Carrito
                  onQuantityChange={cambiarCantidad}
                  onRemove={quitar}
                  onClear={vaciar}
                />
              )}
            />
            <Route
              path="/checkout"
              element={protegida(
                ['CLIENTE'],
                <Checkout
                  onSesionVencida={sesionVencida}
                  onPedidoCreado={pedidoCreado}
                />
              )}
            />
            <Route
              path="/pedidos"
              element={protegida(
                ['CLIENTE'],
                <MisPedidos onSesionVencida={sesionVencida} onVolverAPedir={volverAPedir} />
              )}
            />
            <Route
              path="/pedidos/pago/:pagoId"
              element={protegida(['CLIENTE'], <EstadoPago onSesionVencida={sesionVencida} />)}
            />

            {/* CHEF */}
            <Route
              path="/mis-publicaciones"
              element={protegida(
                ['CHEF'],
                <MisPublicaciones onSesionVencida={sesionVencida} />
              )}
            />
            <Route
              path="/pedidos-recibidos"
              element={protegida(
                ['CHEF'],
                <PedidosRecibidos onSesionVencida={sesionVencida} />
              )}
            />
            <Route
              path="/dashboard"
              element={protegida(['CHEF'], <Dashboard onSesionVencida={sesionVencida} />)}
            />
            <Route path="/publicar" element={formularioPlato} />
            <Route path="/publicar/:id" element={formularioPlato} />

            {/* ADMIN */}
            <Route
              path="/admin"
              element={protegida(
                ['ADMIN'],
                <Admin onSesionVencida={sesionVencida} />
              )}
            />

            {/* Cualquier rol con sesión */}
            <Route
              path="/perfil"
              element={protegida(
                ['CLIENTE', 'CHEF', 'ADMIN'],
                <Perfil onSesionVencida={sesionVencida} />
              )}
            />

            {/* 404: tiene que ir última */}
            <Route path="*" element={<NoEncontrado />} />
          </Routes>
        </main>
        <Footer />
      </>
    )
  }

  return (
    <>
      {pantalla()}
      <Toast
        message={aviso?.texto ?? ''}
        tipo={aviso?.tipo}
        visible={visible}
        avisoId={avisoId}
        duracion={DURACION_AVISO}
        onClose={() => dispatch(cerrarAviso())}
      />
    </>
  )
}

export default App
