// Pestaña "¿Cómo funciona?": explica en palabras simples el score y la lista optimizada.
// Las fórmulas completas están en el README del repositorio.
export default function HowItWorks({ onStart }) {
  return (
    <section className="how">
      <div className="card">
        <p className="eyebrow">El score de LiquiVerde</p>
        <h2>Un número de 0 a 100 para comparar productos</h2>
        <p className="lead">
          Cada producto recibe un <strong>score</strong> que resume qué tan buena compra es. Más alto es mejor. Es
          el promedio de tres ejes, y los tres pesan lo mismo:
        </p>

        <div className="axes">
          <Axis icon="💰" title="Económico" question="¿Cuánto cuesta realmente?">
            <p>
              Se compara el <strong>precio por kilo o litro</strong> con el del producto más barato de su
              categoría, usando el mejor precio entre las tiendas. Así un envase grande no sale perjudicado por
              costar más en total.
            </p>
            <Formula>100 × precio más barato de la categoría ÷ precio del producto</Formula>
            <p className="hint">Si cuesta el doble por kilo que el más barato, obtiene 50.</p>
          </Axis>

          <Axis icon="🌍" title="Ambiental" question="¿Cuánto impacta al planeta?">
            <p>Es el promedio de dos indicadores:</p>
            <ul>
              <li>
                <strong>Green-Score</strong> (de A a E), el indicador de impacto ambiental de Open Food Facts.
              </li>
              <li>
                <strong>CO₂ por kilo</strong>, comparado con el producto que menos emite en su categoría, con la
                misma fórmula que el precio.
              </li>
            </ul>
          </Axis>

          <Axis icon="🍎" title="Social" question="¿Qué tan bueno es para tu salud?">
            <p>Es el promedio de dos indicadores:</p>
            <ul>
              <li>
                <strong>Nutri-Score</strong> (de A a E), la calidad nutricional.
              </li>
              <li>
                <strong>NOVA</strong> (de 1 a 4), cuánto procesamiento industrial tiene el alimento.
              </li>
            </ul>
          </Axis>
        </div>

        <h3>Cómo se convierten las notas a puntos</h3>
        <div className="scales">
          <Scale title="Green-Score y Nutri-Score" values={[['A', 100], ['B', 75], ['C', 50], ['D', 25], ['E', 0]]} />
          <Scale title="NOVA" values={[['1', 100], ['2', 67], ['3', 33], ['4', 0]]} nova />
        </div>

        <h3>Ejemplo</h3>
        <p>
          Una leche cuesta <strong>$1.200 por litro</strong> y la más barata de su categoría cuesta{' '}
          <strong>$900</strong>: su eje económico es 100 × 900 ÷ 1.200 = <strong>75</strong>. Si su Green-Score es
          D (25 puntos) y es la que menos CO₂ emite (100 puntos), su eje ambiental es <strong>62,5</strong>. Con
          Nutri-Score B (75) y NOVA 1 (100), su eje social es <strong>87,5</strong>. Su score es el promedio de los
          tres: <strong>75</strong>.
        </p>

        <h3>¿Y si falta un dato?</h3>
        <p>
          Se promedian solo los datos disponibles. Por ejemplo, la sal no tiene Nutri-Score (no aplica), así que su
          eje social usa solo NOVA. Cuando un dato no existía en Open Food Facts, se estimó con la mediana de
          productos de su misma marca o categoría, y se marca con un <span className="estimated">*</span>.
        </p>
      </div>

      <div className="card">
        <p className="eyebrow">La lista optimizada</p>
        <h2>La compra más sostenible que cabe en tu presupuesto</h2>
        <ol className="steps-list">
          <li>
            Eliges <strong>qué categorías</strong> necesitas, <strong>cuántas unidades</strong> y{' '}
            <strong>cuánto quieres gastar</strong>.
          </li>
          <li>
            En cada tienda, LiquiVerde prueba las combinaciones posibles (un producto por categoría) con un algoritmo
            de <strong>programación dinámica</strong>, el problema de la <em>mochila</em>.
          </li>
          <li>
            Se queda con la combinación de <strong>mejor score promedio</strong> que no supera tu presupuesto. Si
            hay empate, gana la más barata.
          </li>
          <li>
            Te recomienda la tienda con la mejor lista, y puedes comparar con las demás para comprar todo en un solo
            lugar.
          </li>
        </ol>

        <h3>Ahorro y huella de carbono</h3>
        <p>
          La lista se compara con una <strong>compra promedio</strong>: el precio y el CO₂ promedio de cada
          categoría. A veces la lista más sostenible <strong>cuesta un poco más</strong> que el promedio; ahí te
          mostramos cuánto más pagas, y tú decides. Tu presupuesto siempre se respeta.
        </p>

        <h3>Alternativas mejores</h3>
        <p>
          En el análisis de cada producto, LiquiVerde sugiere hasta tres alternativas de su misma categoría. Para
          cada una calcula un <strong>beneficio</strong>: los puntos de score que ganas más medio punto por cada 1 %
          que ahorras por kilo. Después lo ajusta según qué tan <strong>parecido es el tamaño del envase</strong>, para
          sugerir primero reemplazos naturales. Nunca sugiere algo más barato que sea mucho menos sostenible (más de 5
          puntos de score menos).
        </p>

        {onStart && (
          <button className="primary-action" onClick={onStart}>
            Armar mi lista →
          </button>
        )}
      </div>
    </section>
  )
}

function Axis({ icon, title, question, children }) {
  return (
    <div className="axis">
      <div className="axis-title">
        <span className="axis-icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <h3>{title}</h3>
          <p className="hint">{question}</p>
        </div>
      </div>
      {children}
    </div>
  )
}

function Formula({ children }) {
  return <p className="formula">{children}</p>
}

function Scale({ title, values, nova = false }) {
  return (
    <div className="scale">
      <p className="hint">{title}</p>
      <div className="scale-values">
        {values.map(([grade, points]) => (
          <div key={grade} className="scale-item">
            <span className={`grade ${nova ? `nova-${grade}` : `grade-${grade.toLowerCase()}`}`}>{grade}</span>
            <small>{points} pts</small>
          </div>
        ))}
      </div>
    </div>
  )
}
