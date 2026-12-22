/**
 * Preguntas frecuentes: el contenido del panel de ayuda de la navbar.
 *
 * Cada respuesta describe lo que la interfaz hace HOY, con los nombres que
 * muestra en pantalla. Si cambia un boton o una regla, se cambia aqui en el
 * mismo commit: una ayuda que contradice al sitio es peor que no tenerla.
 *
 * Texto plano: se pinta como texto, nunca como HTML (CLAUDE.md, seguridad #3).
 * Cada string de `respuesta` es un parrafo; `lista`, si esta, va despues.
 *
 * Las palabras clave van entre dobles asteriscos (`**Mis barajas**`) y el panel
 * las pinta en negrita violeta. Se marcan con criterio: nombres de botones y
 * secciones que el usuario va a buscar en pantalla, y terminos de reglas. Si
 * todo esta resaltado, nada destaca.
 *
 * Lo de la mesa de juego sale solo con la mesa encendida (`MESA_ACTIVA`):
 * apagada, la ayuda es la de siempre.
 */

import { MESA_ACTIVA } from "./mesa/activa";

export interface FaqItem {
  pregunta: string;
  respuesta: string[];
  lista?: string[];
}

export interface FaqSection {
  titulo: string;
  items: FaqItem[];
}

export interface Segmento {
  texto: string;
  destacado: boolean;
}

/**
 * Parte un texto en trozos normales y destacados segun los `**`. Con split y
 * un grupo de captura, los indices impares son siempre lo que iba entre
 * asteriscos. Los trozos vacios se descartan.
 */
export function segmentos(texto: string): Segmento[] {
  return texto
    .split(/\*\*(.+?)\*\*/)
    .map((t, i) => ({ texto: t, destacado: i % 2 === 1 }))
    .filter((s) => s.texto !== "");
}

/** Minusculas, sin tildes y sin los `**`: "vacíar" encuentra «Vaciar». */
const plano = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("*", "")
    .toLowerCase();

/**
 * Las preguntas que tienen todas las palabras de la busqueda, en la pregunta
 * o en la respuesta. Las secciones que quedan sin preguntas no salen.
 */
export function buscarEnAyuda(consulta: string, faq: FaqSection[]): FaqSection[] {
  const palabras = plano(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return faq;
  return faq
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => {
        const texto = plano([i.pregunta, ...i.respuesta, ...(i.lista ?? [])].join(" "));
        return palabras.every((p) => texto.includes(p));
      }),
    }))
    .filter((s) => s.items.length > 0);
}

/** La mesa de juego (GAME.md): solo con la mesa encendida. */
const MESA: FaqSection = {
  titulo: "La mesa de juego",
  items: [
    {
      pregunta: "¿Qué es la Mesa?",
      respuesta: [
        "Una mesa para **probar tus barajas contra otra persona**, cada uno desde su computador. Se juega moviendo cartas, como en la mesa de verdad: el sitio **no aplica reglas ni resuelve efectos**. Los efectos se conversan por fuera (en Discord, por ejemplo) y cada uno los hace a mano.",
        "Es para **escritorio**: hace falta una pantalla de al menos 1024 píxeles de ancho. Y hay que **iniciar sesión**.",
      ],
    },
    {
      pregunta: "¿Cómo juego con alguien?",
      respuesta: [
        "En **Mesa**, elige el **formato** y la **serie** (al mejor de 3 o de 5) y toca **«Crear sala»**. Pásale a tu rival el **código** de seis letras o el enlace de **«Copiar enlace»**; él lo escribe en **«Unirse con un código»**.",
        "Cada uno elige una de sus barajas, que tiene que **cumplir en el formato de la sala**, y toca **«Estoy listo»**. Con los dos listos aparece la mesa, con la mano de 8 ya robada y el oro inicial en la Reserva.",
      ],
    },
    {
      pregunta: "¿Cómo muevo las cartas?",
      respuesta: [
        "**Arrástralas** de una zona a otra, o toca una carta para abrir su **menú** (mandarla a otra zona, voltearla, ponerle contadores…). Para **leerla**, deja el cursor encima: medio segundo después aparece en grande, con su texto. Cada zona tiene el suyo: el del **Castillo** roba, bota, mira, muestra, busca y baraja. Al arrastrar, la zona donde caería la carta se marca. Todo se puede hacer también con el **teclado**: **Tab** entra al tablero, las **flechas** pasan de una carta a otra y **Enter** abre su menú.",
        "Arriba, siempre a la vista, están el **turno**, **Pasar turno**, **Mulligan**, **Agrupar** y **Lanzar moneda**, y la mesa dice **de quién es el turno**: su nombre arriba, su foto y sus Líneas encendidas. Un aviso dice lo que salió en la moneda, y **«Tu turno»** aparece al centro cuando te lo pasa el rival. Las fases no se marcan: se conversan entre los dos. Con la mesa seleccionada (un clic basta) hay atajos: **R** roba, **T** pasa tu turno y **M** lanza la moneda. A un costado va el **registro** con todo lo que pasó, turno por turno; toca el nombre de una carta para verla, cada jugador con su color: **amarillo** quien creó la sala y **celeste** quien entró. Con rival, la mesa se recorre hacia abajo y **tu mano queda fija** al pie de la pantalla.",
      ],
    },
    {
      pregunta: "¿Qué ve mi rival?",
      respuesta: [
        "Todo lo que está sobre la mesa, y la cantidad de cartas de tu mano y tu Castillo, **nunca cuáles son**. **«Buscar»** lleva una carta a tu mano sin mostrarla; **«Buscar y mostrar»** se la enseña a los dos antes, para que tu rival compruebe que cumple.",
        "Si un efecto le deja **botar o mirar tu Castillo**, lo hace él mismo desde su menú: se hace al instante, sin pedirte permiso, y queda en el registro. Lo que mira solo lo ve él.",
      ],
    },
    {
      pregunta: "¿Cómo termina un juego y la serie?",
      respuesta: [
        "Con **«Terminar juego»**, en el menú **«Partida»** de arriba: declara si **ganaste, perdiste o fue empate**, y tu rival lo confirma. Si **no está de acuerdo**, el juego se **anula** y se juega de nuevo, sin sumar. **«Rendirme»** le da el juego a tu rival en el acto.",
        "Entre un juego y otro puedes **cambiar cartas con tu Mazo de Soporte**, una por otra y siempre con 50 en el Castillo. Los cambios siguen para el resto de la serie; tu baraja guardada no cambia. La serie la gana quien llega primero a 2 juegos (o a 3, al mejor de 5).",
      ],
    },
    {
      pregunta: "¿Y si se me corta internet o recargo la página?",
      respuesta: [
        "**Vuelves a la mesa tal como estaba.** Mientras no estés, tu rival ve una cuenta regresiva: si no vuelves en **2 minutos**, **la serie es para él** y la sala se cierra.",
      ],
    },
    {
      pregunta: "¿Cómo salgo de una sala?",
      respuesta: [
        "Antes de empezar, con **«Cerrar la sala»** si la creaste tú, o **«Salir de la sala»** si entraste con el código.",
        "Con la serie empezada hay dos formas; mientras juegas están en el menú **«Partida»**. **«Salir por ahora»** te devuelve a Mesa y deja la sala abierta en **«Tus salas abiertas»**, para volver; si no vuelves en **2 minutos**, la serie es para tu rival. **«Abandonar la serie»** se la da en el acto y cierra la sala para los dos.",
        "Una sala donde no queda **nadie conectado** por **15 minutos** se cierra sola, con lo que se estaba jugando: deja de aparecer en «Tus salas abiertas» y su código ya no sirve.",
      ],
    },
    {
      pregunta: "¿Puedo practicar solo?",
      respuesta: [
        "Sí: en **Mesa**, en la tarjeta **«Solitario»**, con el botón **«Practicar»**. Eliges una de tus barajas y la juegas sin rival, con la misma mesa.",
      ],
    },
  ],
};

export const FAQ: FaqSection[] = [
  {
    titulo: "Primeros pasos",
    items: [
      {
        pregunta: "¿Qué es DeckForge?",
        respuesta: [
          "Un **constructor de barajas** para el formato **Escuelas Elementales** de Mitos y Leyendas. Tiene el catálogo completo de las diez ediciones del formato, más las cartas de sus packs especiales (en **Adicionales**) y otros artes de cartas que ya están (en **Arte Alternativo**), y te ayuda a armar una baraja que cumpla las reglas.",
        ],
      },
      {
        pregunta: "¿Necesito crear una cuenta?",
        respuesta: [
          "Para ver el **Catálogo**, los **Documentos**, las **Novedades** y la **Comunidad**, no. Tampoco para abrir una baraja o una colección que te compartan por enlace.",
          "Para **armar barajas** y llevar tu **colección**, sí. Se inicia sesión con **Google** y es **gratis**.",
        ],
      },
    ],
  },
  {
    titulo: "El catálogo",
    items: [
      {
        pregunta: "¿Cómo encuentro una carta?",
        respuesta: [
          "Escribe en el **buscador** el nombre o parte de lo que dice la carta. Con el **botón del embudo** abres los filtros: edición, habilidad, **efecto**, tipo, raza, escuela elemental, frecuencia, coste y fuerza. **Habilidad** es lo que la carta es (Única, Furia, Guardián…) y **efecto**, lo que hace: destruir, desterrar, robar, buscar, recuperar del Cementerio, dar Indestructible a otras… El número del botón te dice cuántos filtros tienes puestos.",
          "**Toca una carta** para verla en grande, con su texto completo y el nombre de quien la ilustró.",
        ],
      },
      {
        pregunta: "¿En qué orden salen las cartas?",
        respuesta: [
          "Primero la **edición más nueva**, Escuelas Elementales, y después Bushido; al final, Adicionales y Arte Alternativo. Dentro de cada edición, de la **frecuencia más rara** a la más común. Arte Alternativo va antes agrupado por la edición de donde sale cada arte, de la más nueva a la más vieja.",
          "El botón de las **flechas**, dentro del buscador, cambia el orden a **nombre de la A a la Z**, luego de la **Z a la A** y de vuelta al de siempre. Está en el catálogo, en el constructor, en tu colección y en la Comunidad, y el **embudo con una X** (limpiar filtros) también lo vuelve al de siempre. La lista de tu baraja sigue siempre el orden de edición y frecuencia.",
        ],
      },
      {
        pregunta: "¿Puedo compartir una búsqueda?",
        respuesta: [
          "Sí. La búsqueda y los filtros quedan en la **dirección de la página**: copia el enlace y quien lo abra verá las mismas cartas. Por lo mismo, si vas a otra sección y vuelves con **«atrás»**, los filtros siguen puestos.",
        ],
      },
      {
        pregunta: "¿Hay atajos de teclado?",
        respuesta: [
          "La tecla **«/»** lleva al buscador desde cualquier parte del catálogo, del constructor o de tu colección. **Esc** cierra la carta abierta.",
          "En el teléfono, el botón **«atrás»** también cierra la carta, en vez de salir de la página.",
        ],
      },
    ],
  },
  {
    titulo: "El constructor",
    items: [
      {
        pregunta: "¿Cómo armo una baraja?",
        respuesta: [
          "En **Mis barajas**, con **«Armar una baraja»**, entras al **Constructor**. Agrega cartas con el botón **+** de cada una. El panel **«La baraja»** (en el teléfono, la barra de abajo) lleva la cuenta, muestra la **curva de coste** y te dice qué falta para que la baraja sea legal.",
        ],
      },
      {
        pregunta: "¿Qué reglas revisa?",
        respuesta: ["Las del formato:"],
        lista: [
          "**50 cartas** justas, contando el oro inicial.",
          "Un **oro inicial**.",
          "Al menos **15 Aliados o 15 Tótems**. Tiene que cumplirlo un tipo solo: 14 y 14 no alcanzan.",
          "Hasta **3 copias** de cada carta, o **1 si es Única**. Los **Oros sin habilidad** y los **Mercenarios** no tienen tope.",
          "Una sola **afinidad** para todos tus Aliados.",
          "Un **side deck** de hasta 10 cartas.",
          "La **Banlist** del formato: sin cartas **baneadas**, y con las cartas que declara Únicas a una copia.",
          "En **VCR** e **Infantería**, solo las frecuencias que admiten.",
        ],
      },
      {
        pregunta: "¿Qué formatos hay?",
        respuesta: [
          "Tres, dentro de Escuelas Elementales. Se elige en el panel de la baraja, en **Formato**, y cada uno tiene su propia **Banlist**; el DAR y la Fe de Erratas son los mismos para los tres:",
        ],
        lista: [
          "**Estándar:** todas las frecuencias.",
          "**VCR:** solo cartas **Vasallo, Cortesano o Real**.",
          "**Infantería:** solo cartas **Vasallo o Cortesano**.",
          "Los **Oros** entran en los tres. Una carta vale si alguna de sus impresiones en las diez ediciones, de Bushido a Escuelas Elementales, es de esa frecuencia, y entonces se puede usar con cualquier arte. El constructor solo ofrece las cartas del formato elegido.",
        ],
      },
      {
        pregunta: "¿Qué significan los colores del estado de la baraja?",
        respuesta: [
          "Sobre la lista de la baraja, una **barra** avanza hacia las 50 cartas y debajo va lo que falta corregir:",
        ],
        lista: [
          "**Verde:** la baraja cumple las reglas del formato.",
          "**Ámbar:** está **incompleta**; cada línea dice qué falta, como el oro inicial o Aliados para llegar a 15.",
          "**Rojo:** lleva una carta **baneada**, o una que no es del formato (en VCR, una Ultra Real), y queda fuera del formato aunque esté completa.",
        ],
      },
      {
        pregunta: "¿Qué significa el marco dorado o rojo de una carta?",
        respuesta: [
          "**Dorado, «Errata»**: la Fe de Erratas o la Banlist del formato corrigen esa carta. Su detalle ya muestra el **texto corregido**, con sus keywords, y lo que cambió la errata va en **dorado**. El constructor juega con ese texto: si la errata la vuelve **Única**, admite una sola copia. El texto impreso en la carta puede decir otra cosa; manda el corregido.",
          "**Rojo, «Baneada»**: la Banlist del formato la prohíbe, y la carta se ve **en gris** (en su detalle conserva el color). Se puede agregar igual, pero la baraja queda **fuera del formato** y lo dicen el constructor, la página de la baraja y la imagen descargada.",
          "Como cada formato tiene su Banlist, los marcos cambian con él: una carta puede ser Única en Estándar y estar baneada en VCR. El catálogo se mira en Estándar; para ver otro, elige en **Filtros → Formato**.",
        ],
      },
      {
        pregunta: "¿Puedo elegir otro arte de una carta?",
        respuesta: [
          "Sí. Si la carta tiene más de una impresión, su detalle muestra bajo la imagen la fila **Impresiones**, con sus artes alternativos y reimpresiones. Al pulsar una, el detalle pasa a esa impresión, y en el constructor **«Agregar a la baraja»** agrega la elegida.",
          "Si la baraja ya lleva la carta con otro arte, el detalle ofrece **«Usar este arte en la baraja»**, que pasa todas sus copias a la impresión elegida. Las miniaturas marcan cuántas copias llevas de cada una.",
          "Todas las impresiones son la misma carta: cuentan juntas para el tope de copias.",
        ],
      },
      {
        pregunta: "¿Qué tipos de Oro hay?",
        respuesta: [
          "Tres, y cada uno tiene su opción en **Filtros → Tipo**, bajo «Oro» (que los muestra todos):",
        ],
        lista: [
          "**Con habilidad:** cartas como cualquier otra. Hasta **3 copias**, o **1** si es Única.",
          "**Sin habilidad:** los Oros con que se paga todo. **Sin tope** de copias, y cualquiera puede ser el **oro inicial** de la baraja.",
          "**Oro inicial:** los «Oro Inicial» a arte completo, de cada edición y de cada raza (estos, tres por raza en **Adicionales**). Funcionan **igual** que los sin habilidad; están aparte para elegir un oro inicial vistoso.",
        ],
      },
      {
        pregunta: "¿Cómo elijo el oro inicial?",
        respuesta: [
          "En el panel de la baraja, cada **Oro sin habilidad** u **Oro inicial** de la baraja (no del side deck) lleva un **botón con una moneda**: tócalo y ese Oro pasa a ser el inicial. Tiene que ser un Oro del que lleves **una sola copia**.",
        ],
      },
      {
        pregunta: "¿Qué es la afinidad?",
        respuesta: [
          "La forma en que se agrupan tus Aliados. Hay tres, y basta con cumplir **una**:",
        ],
        lista: [
          "**Por raza:** todos tus Aliados de la misma raza.",
          "**Por escuela elemental:** todos de las dos razas de una escuela.",
          "**Por atributo:** todos Luz, o todos Oscuridad.",
        ],
      },
      {
        pregunta: "¿Cómo quito una carta?",
        respuesta: [
          "Con el botón **−** del pie de la carta en el catálogo del constructor, o con el **−** de su fila en el panel de la baraja. También desde el detalle de la carta, con **«Quitar una copia»**.",
          "Para empezar de nuevo, **«Vaciar la baraja»** quita todas las cartas de una vez. Antes te pide confirmar, para que no la pierdas por un toque accidental.",
        ],
      },
      {
        pregunta: "¿Qué es la curva de coste?",
        respuesta: [
          "Las barras que muestran cuántas cartas llevas de cada **coste**, de 0 a 6 o más. Están en el panel del constructor y al final de la página de la baraja. Sirven para ver de un vistazo si la baraja está cargada de cartas caras. Solo cuentan la baraja, no el side deck, y los **Oros** van aparte porque no tienen coste.",
        ],
      },
      {
        pregunta: "¿Por qué desaparecieron cartas del constructor?",
        respuesta: [
          "Cuando agregas Aliados, el constructor muestra **solo los Aliados que caben** en la afinidad de tu baraja, y te lo avisa sobre las cartas. Talismanes, Armas, Tótems y Oros siguen apareciendo todos. Para cambiar de afinidad, **quita los Aliados** de la baraja.",
          "Si una carta no se puede agregar, por ejemplo porque ya tienes las copias máximas, el constructor **te dice el motivo** en un aviso arriba a la derecha.",
        ],
      },
      {
        pregunta: "¿Cómo armo el side deck?",
        respuesta: [
          "Junto al botón **«Filtros»** del constructor hay un selector que dice **«Baraja»**. Ábrelo, elige **«Side deck»** y las cartas que agregues irán ahí. El side comparte con la baraja el tope de copias y las cartas Únicas.",
        ],
      },
    ],
  },
  {
    titulo: "Guardar y compartir",
    items: [
      {
        pregunta: "¿Cómo guardo una baraja?",
        respuesta: [
          "Ponle un **nombre** y toca **«Guardar baraja»**. Queda en **Mis barajas**: toca su tarjeta para verla, o usa sus botones para editarla, descargarla como imagen, compartirla, duplicarla o borrarla.",
          "Dos barajas **no pueden llamarse igual**: si el nombre ya existe, el constructor te pide otro. Al duplicar o guardar una baraja compartida con un nombre repetido, se le agrega **«(copia)»**.",
          "Si la baraja está **incompleta** o lleva una carta **baneada**, el constructor te muestra qué le falta y pregunta antes de guardar: puedes **«Guardar igual»** y terminarla después. Al guardar cambios en una baraja que ya existía, también pide confirmar, porque reemplaza la versión anterior.",
        ],
      },
      {
        pregunta: "¿Se pierde la baraja si salgo del constructor sin guardar?",
        respuesta: [
          "No. Mientras armas, el sitio recuerda la baraja en curso: si recargas la página, vas a otra sección o cierras la pestaña, al volver al constructor te pregunta **«¿Recuperar baraja sin guardar?»**.",
          "**«Recuperar»** sigue donde quedaste. **«Descartar»** la deja ir: empiezas de cero o, si estabas editando una baraja guardada, vuelve a como estaba. Al **guardar**, la pregunta ya no aparece.",
          "Se recuerda una sola baraja a la vez: la última que estabas armando.",
        ],
      },
      {
        pregunta: "¿Dónde quedan guardadas?",
        respuesta: [
          "En **tu cuenta**. Las ves en cualquier equipo donde inicies sesión.",
          "Si tenías barajas guardadas en el navegador de antes, se pasan a tu cuenta la primera vez que inicias sesión.",
        ],
      },
      {
        pregunta: "¿Cómo comparto una baraja?",
        respuesta: [
          "Toca el **botón del enlace** (la cadena), en la página de la baraja o en su tarjeta de Mis barajas, y se copia un enlace. Quien lo abra ve tu baraja completa y puede **guardarla en sus barajas**.",
        ],
      },
      {
        pregunta: "¿Cómo pruebo una mano inicial?",
        respuesta: [
          "Al final de la página de la baraja, en **«Probar una mano»**. **«Robar mano»** saca 8 cartas al azar, sin el oro inicial. **«Mulligan»** vuelve a barajar y roba una carta menos cada vez.",
        ],
      },
      {
        pregunta: "¿Puedo compartir la baraja como imagen?",
        respuesta: [
          "Sí. El **botón de la imagen**, en la página de la baraja o en su tarjeta de Mis barajas, descarga una imagen con el nombre, todas las cartas agrupadas por tipo y cuántas copias llevas de cada una. Sirve para redes o para un chat.",
        ],
      },
      {
        pregunta: "¿Cómo paso mis barajas a otro computador?",
        respuesta: ["Solo **inicia sesión** en el otro computador y ahí estarán."],
      },
      {
        pregunta: "¿Puedo elegir la imagen de mi baraja?",
        respuesta: [
          "Sí. En la página de la baraja, toca la **estrella** junto a una carta: esa carta queda de **portada**, y es la imagen que acompaña a la baraja en Mis barajas y en la Comunidad. Si no eliges ninguna, va su Aliado con más copias. En el teléfono las estrellas se ven siempre; en el computador aparecen al pasar el cursor sobre la carta.",
        ],
      },
    ],
  },
  {
    titulo: "Mi colección",
    items: [
      {
        pregunta: "¿Para qué sirve la colección?",
        respuesta: [
          "Para llevar dos listas: las cartas que **tienes** y las que **te faltan**, que son las que quieres conseguir. Está en **Colección**, en la barra de arriba.",
        ],
      },
      {
        pregunta: "¿Cómo agrego cartas?",
        respuesta: [
          "En **«Agregar»** (el selector junto a los filtros, que empieza en «Tengo») está todo el catálogo, con el buscador y los filtros. En cada carta:",
        ],
        lista: [
          "**«Tengo»** la pasa a tus cartas. Ahí, el **+** y el **−** cambian las copias.",
          "El **corazón** la anota en las que te faltan, aunque ya tengas alguna copia. En «Faltan», el **+** y el **−** dicen cuántas copias te faltan, hasta 99 por carta, como en «Tengo».",
        ],
      },
      {
        pregunta: "Tengo una copia y quiero tres, ¿cómo lo anoto?",
        respuesta: [
          "Una carta puede estar en las dos listas: deja **1** en **«Tengo»** y anota **2** en **«Faltan»**. Cada fila dice lo que hay en la otra lista («te faltan 2», «tienes 1»).",
        ],
      },
      {
        pregunta: "¿Qué pasa cuando consigo una carta que me faltaba?",
        respuesta: [
          "En **«Faltan»**, toca **«Conseguí una»**: suma una copia en **«Tengo»** y resta una de las que te faltan. Cuando ya no falta ninguna, sale de la lista.",
          "Si sumas copias directamente en **«Tengo»**, también se descuentan de las que te faltan. Para sacar una carta de «Faltan» sin marcarla como tuya, baja sus copias con el **−** hasta cero.",
        ],
      },
      {
        pregunta: "¿Los artes alternativos cuentan aparte?",
        respuesta: [
          "Sí: cada **impresión** se marca por separado, porque no es lo mismo tener el arte normal que el alternativo. En el detalle de una carta, la fila **Impresiones** marca cuántas copias tienes de cada arte.",
        ],
      },
      {
        pregunta: "¿Puedo compartir mis listas para cambiar cartas?",
        respuesta: ["Sí, de tres formas:"],
        lista: [
          "El botón del **enlace**, junto a «Filtros», copia un enlace con tus dos listas. Quien lo abra ve lo que tienes y lo que te falta, sin poder cambiarlo, y su propia colección no se toca.",
          "El botón de la **imagen** descarga una imagen de la lista que estás viendo, «Tengo» o «Faltan», con los filtros que tengas puestos. Bajo cada carta van su **nombre**, su **edición** y su **frecuencia**, para que quien la vea sepa exactamente cuál es. Si la lista es muy larga, sale en **varias imágenes** para que las cartas se vean bien, y en el teléfono puedes compartirlas todas juntas.",
          "El botón de la **lista** copia como texto la lista que estás viendo, una carta por línea: las copias, el nombre y, entre paréntesis, la **edición** y la **frecuencia** («3x Akiko Yamamoto (Escuelas Elementales, Mega Real)»). Pégala en **WhatsApp** o donde quieras; los títulos salen en negrita. Si el navegador no deja copiar, se descarga como archivo de texto.",
        ],
      },
      {
        pregunta: "¿Dónde se guarda mi colección?",
        respuesta: [
          "En **tu cuenta**, igual que las barajas: la ves en cualquier equipo donde inicies sesión.",
        ],
      },
    ],
  },
  {
    titulo: "Tu cuenta y la Comunidad",
    items: [
      {
        pregunta: "¿Cómo inicio sesión?",
        respuesta: [
          "Toca la **flecha de entrar**, arriba a la derecha, y luego **«Iniciar sesión con Google»**. Si es la primera vez, tu cuenta se crea en ese momento.",
          "Tu **nombre y tu correo** no se muestran a nadie. En la Comunidad apareces con el **alias** que elijas.",
        ],
      },
      {
        pregunta: "¿Cómo pongo una foto de perfil?",
        respuesta: [
          "En **«Tu cuenta»**, con **«Poner foto»**. Elige cualquier imagen: se recorta al cuadrado del centro y se achica antes de subirla. Primero tienes que elegir un **alias**.",
          "La foto se ve arriba a la derecha y junto a tu alias en la **Comunidad**. Para cambiarla usa **«Cambiar foto»**, y para borrarla, el botón de la **papelera** que va a su lado.",
        ],
      },
      {
        pregunta: "¿Qué se guarda en la cuenta?",
        respuesta: [
          "Tus **barajas** y tu **colección**. Quedan en tu cuenta cada vez que guardas, y en **«Tu cuenta»** puedes forzarlo con **«Actualizar ahora»**.",
          "Lo único que no se guarda en la cuenta es el borrador del constructor: queda en el navegador donde lo dejaste, hasta que cierres sesión.",
        ],
      },
      {
        pregunta: "¿Qué pasa si cierro sesión?",
        respuesta: [
          "Tus barajas y tu colección **siguen en tu cuenta**, y **se borran de este navegador**: si alguien más lo usa después, no las ve ni se le pasan a su cuenta. El borrador del constructor también se borra.",
          "Si al cerrar sesión no se pudo guardar lo último (sin internet, por ejemplo), eso queda en el navegador y se sube cuando vuelvas a entrar con tu cuenta.",
        ],
      },
      {
        pregunta: "¿Cómo publico una baraja?",
        respuesta: [
          "Abre la baraja desde **Mis barajas** y, en el selector que dice **«Privada»**, elige **«Pública»**. La primera vez te pide un **alias**. Solo se pueden publicar barajas **legales**; si la editas y deja de serlo, se quita de la Comunidad.",
          "Para quitarla, elige **«Privada»**. En Mis barajas, las públicas llevan la etiqueta **«Pública»** con sus likes.",
        ],
      },
      {
        pregunta: "¿Cómo funciona la Comunidad?",
        respuesta: [
          "Ahí están las barajas que publicaron otros jugadores. Con el botón **Filtros** (el embudo) las filtras por **formato** y por raza, escuela o atributo, y las ordenas por **más likes**, **tendencia** (likes de los últimos 7 días), **más recientes** o **más copiadas**. También por **nombre**, con el botón de las flechas dentro del buscador.",
          "Con tu cuenta puedes darles **like**, **guardarlas en tus barajas** o **reportarlas** con la bandera si tienen algo ofensivo (también la foto de quien la publicó) o son spam.",
        ],
      },
      {
        pregunta: "Mi baraja dice «Oculta por moderación»",
        respuesta: [
          "Alguien la reportó y se quitó de la Comunidad. La baraja sigue en Mis barajas; solo dejó de verse en público.",
        ],
      },
      {
        pregunta: "¿Cómo borro mi cuenta?",
        respuesta: [
          "En **«Tu cuenta»**, con **«Borrar mi cuenta»**. Se borran al instante tu cuenta, tu foto, tus barajas, tu colección y tus likes. Más detalles en **Políticas de privacidad**, al pie de cada página.",
        ],
      },
    ],
  },
  ...(MESA_ACTIVA ? [MESA] : []),
  {
    titulo: "Las secciones del sitio",
    items: [
      {
        pregunta: "¿Qué hay en cada sección?",
        respuesta: [
          MESA_ACTIVA
            ? "**Mis barajas**, **Colección** y **Mesa** aparecen en la barra de arriba cuando inicias sesión. **Novedades** se abre con su icono, arriba a la derecha, junto al de la ayuda."
            : "**Mis barajas** y **Colección** aparecen en la barra de arriba cuando inicias sesión. **Novedades** se abre con su icono, arriba a la derecha, junto al de la ayuda.",
        ],
        lista: [
          "**Catálogo:** todas las cartas del formato, con buscador y filtros.",
          "**Mis barajas:** las barajas que guardaste. Desde ahí armas una nueva o editas una guardada, en el **Constructor**.",
          "**Colección:** las cartas que tienes y las que te faltan.",
          "**Comunidad:** las barajas que otros jugadores publicaron.",
          ...(MESA_ACTIVA
            ? [
                "**Mesa:** para jugar una de tus barajas contra otra persona, o practicar en solitario.",
              ]
            : []),
          "**Documentos:** el **Documento Actualizado de Reglas**, la **Fe de Erratas** y la **Banlist** de cada formato (Estándar, VCR e Infantería). Se pueden leer en el sitio, abrir en PDF o descargar, y el catálogo y el constructor ya aplican la Fe de Erratas y las Banlists.",
          "**Novedades**, con su icono de arriba a la derecha: lo que ha cambiado en el sitio, de lo más nuevo a lo más antiguo.",
        ],
      },
      {
        pregunta: "¿Dónde están las reglas del juego?",
        respuesta: [
          "En **Documentos**, el **Documento Actualizado de Reglas** (DAR): cómo se juega, regla por regla, con las cartas de ejemplo del catálogo. El **índice** lleva a cada sección, y el **#** que aparece junto a un título copia el enlace exacto a esa regla, para citarla.",
        ],
      },
      {
        pregunta: "¿Puedo usar el sitio con fondo claro?",
        respuesta: [
          "Sí: el botón del **sol o la luna**, arriba a la derecha, cambia entre el **tema oscuro** y el **claro**. El sitio recuerda tu elección.",
        ],
      },
    ],
  },
];
