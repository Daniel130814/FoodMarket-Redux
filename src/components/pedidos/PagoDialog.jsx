// Diálogo de pago para un pedido de Mis pedidos. La vista registra el pago.
import Dialog from '../comunes/Dialog'
import PagoForm from './PagoForm'

// Props: pedidoId (null = cerrado), enviando (pago en curso), onConfirm (recibe el medio y la confirmación), onCancel.
function PagoDialog({ pedidoId, enviando, onConfirm, onCancel }) {
  return (
    <Dialog
      open={pedidoId !== null}
      title={`Pagar el pedido n.º ${pedidoId}`}
      message="Elegí cómo vas a pagar."
      confirmLabel={enviando ? 'Registrando pago...' : 'Registrar pago'}
      confirmVariant="primary"
      confirmForm="pago-pedido"
      confirmDisabled={enviando}
      cancelLabel="Volver"
      onCancel={onCancel}
    >
      <div className="mt-5">
        <PagoForm formId="pago-pedido" disabled={enviando} autoFocus onSubmit={onConfirm} />
      </div>
    </Dialog>
  )
}

export default PagoDialog
