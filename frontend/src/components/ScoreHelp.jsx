// Explicación breve y desplegable de cómo se calcula el score (detalle completo en el README)
export default function ScoreHelp() {
  return (
    <details className="score-help">
      <summary>¿Qué significa el score?</summary>
      <p>
        Cada producto recibe un puntaje de 0 a 100 (más alto = mejor), que es el promedio de tres ejes:
      </p>
      <ul>
        <li>
          <strong>Económico:</strong> su precio por kilo o litro comparado con el más barato de su categoría.
        </li>
        <li>
          <strong>Ambiental:</strong> su Green-Score y sus emisiones de CO₂.
        </li>
        <li>
          <strong>Social:</strong> su calidad nutricional (Nutri-Score) y su nivel de procesamiento (NOVA).
        </li>
      </ul>
      <p>La lista optimizada es la combinación con mejor score promedio que cabe en tu presupuesto.</p>
    </details>
  )
}
