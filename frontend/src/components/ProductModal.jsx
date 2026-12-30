import { useEffect, useRef } from 'react'
import ProductDetail from './ProductDetail'

// Ventana con el detalle de un producto, abierta desde la lista optimizada.
// Usa <dialog> nativo: se cierra con Esc, con el botón o tocando fuera.
export default function ProductModal({ barcode, onClose }) {
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      className="modal"
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()} // clic en el fondo oscuro
    >
      <ProductDetail barcode={barcode} onBack={onClose} backLabel="✕ Cerrar" />
    </dialog>
  )
}
