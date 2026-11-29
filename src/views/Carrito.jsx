// Cesta (/cesta, CLIENTE): muestra la cesta del store y sigue al checkout.
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import CartItem from '../components/cesta/CartItem'
import OrderSummary from '../components/cesta/OrderSummary'
import EmptyState from '../components/comunes/EmptyState'
import LoadingState from '../components/comunes/LoadingState'
import Dialog from '../components/comunes/Dialog'

// Props (de App): onQuantityChange (itemId, cantidad), onRemove (itemId), onClear (vacía la cesta).
function Carrito({ onQuantityChange, onRemove, onClear }) {
  const navigate = useNavigate()

  // Diálogo de "Vaciar cesta" abierto o cerrado.
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false)

  const { carrito, loading } = useSelector((state) => state.carrito)
  const { items, totalEstimado } = carrito
  const unidades = items.reduce((suma, item) => suma + item.cantidad, 0)

  if (loading) {
    return <LoadingState message="Cargando tu cesta..." />
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title="Tu cesta está vacía"
        message="Sumá platos de los chefs de tu barrio y los armamos para entregártelos hoy."
        actionLabel="Ver platos de hoy"
        onAction={() => navigate('/catalogo')}
      />
    )
  }

  return (
    <>
      <Link to="/catalogo" className="inline-flex min-h-[44px] items-center gap-1 text-label-lg text-on-surface-variant hover:text-primary">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
        Seguir explorando
      </Link>
      <h1 className="mt-4 font-display text-display-lg-mobile text-primary lg:text-[52px] lg:leading-[56px]">Tu cesta</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-8">
          {/* Lista simple, sin agrupar por chef: cada ítem muestra el suyo */}
          <ul className="divide-hair rounded-xl bg-surface-container-lowest p-5 shadow-ambient sm:p-7">
            {items.map((item) => (
              <CartItem key={item.id} item={item} onQuantityChange={onQuantityChange} onRemove={onRemove} />
            ))}
          </ul>
          <button type="button" className="btn btn-quiet mt-4" onClick={() => setConfirmandoVaciar(true)}>
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">delete_sweep</span>
            Vaciar cesta
          </button>
        </div>
        <div className="lg:col-span-4">
          <OrderSummary
            units={unidades}
            subtotal={totalEstimado}
            onConfirm={() => navigate('/checkout')}
            buttonLabel="Continuar con la compra"
          />
        </div>
      </div>

      <Dialog
        open={confirmandoVaciar}
        title="¿Vaciar tu cesta?"
        message="Se van a quitar todos los platos que agregaste."
        confirmLabel="Vaciar cesta"
        cancelLabel="Mantener"
        onConfirm={() => {
          onClear()
          setConfirmandoVaciar(false)
        }}
        onCancel={() => setConfirmandoVaciar(false)}
      />
    </>
  )
}

export default Carrito
