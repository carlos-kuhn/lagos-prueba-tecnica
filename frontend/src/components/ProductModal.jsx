import { useEffect, useRef, useState } from 'react'
import ProductDetail from './ProductDetail'

// Ventana con el detalle de un producto, abierta desde la lista optimizada.
// Usa <dialog> nativo: se cierra con Esc, con el botón o tocando fuera.
export default function ProductModal({ barcode, onClose }) {
  const dialog = useRef(null)
  const [current, setCurrent] = useState(barcode) // cambia al tocar una alternativa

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
      <ProductDetail
        key={current}
        barcode={current}
        onBack={onClose}
        backLabel="✕ Cerrar"
        onSelectProduct={(next) => {
          setCurrent(next)
          dialog.current.scrollTop = 0
        }}
      />
    </dialog>
  )
}
