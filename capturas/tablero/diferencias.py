"""Las diferencias que muestra el tablero, con lo que se propone para cada una.

Al corregir una, se borra de aqui y de TODO.md en el mismo commit. La sesion es
la de TODO.md («Diferencias 1» a «Diferencias 5»).

Cada recorte es (rotulo, vista, ancho, donde), y `donde` es una caja en px
[x, y, ancho, alto] o la pieza a buscar en las medidas:
(familia, texto, cual, margen, ancho minimo, ancho maximo, alto maximo).
"""

E = "escritorio"
T = "telefono"

DIFERENCIAS = [
    # --- Avisos y ventanas -------------------------------------------------
    dict(
        id="constructor", grupo="Avisos y ventanas", sesion=1, tipo="Falla",
        titulo="Si el catálogo no carga, el constructor no avisa",
        pasa="Se queda con el panel a medio cargar, sin decir nada ni dejar reintentar. La Colección sí avisa.",
        propuesta="Mismo aviso y «Reintentar» que la Colección.",
        recortes=[
            ("Constructor", "constructor-error", E, [948, 210, 460, 420]),
            ("Colección", "coleccion-error", E, [480, 210, 460, 420]),
        ],
    ),
    dict(
        id="error-en-linea", grupo="Avisos y ventanas", sesion=1, tipo="Descuido",
        titulo="Un error se ve distinto según la página",
        pasa="En la mesa lleva borde y no lleva icono; en el alias lleva icono y no lleva borde. En Cuenta es solo texto ámbar.",
        propuesta="Una sola pieza ámbar, con borde e icono, para todo error o alerta dentro de la página.",
        recortes=[
            ("Mesa, código malo", "mensaje-error-sala", E, [12, 200, 700, 75]),
            ("Mesa, mano llena", "mensaje-alerta-mano", E, [12, 165, 700, 60]),
            ("Cuenta, alias", "mensaje-error-alias", E, [500, 205, 430, 170]),
        ],
    ),
    dict(
        id="textos", grupo="Avisos y ventanas", sesion=1, tipo="Descuido",
        titulo="La misma acción se avisa con palabras distintas",
        pasa="",
        propuesta="Una fórmula corta para todos: qué cosa y qué pasó. «Baraja «X» guardada.», «Enlace de «X» copiado.» Sin «correctamente», «al portapapeles» ni «Gracias».",
        ejemplos=[
            ("Guardar, en el constructor", "Cambios guardados correctamente en \"X\"."),
            ("Guardar, en una baraja ajena", "Baraja \"X\" guardada en Mis barajas."),
            ("Duplicar, en Mis barajas", "Baraja duplicada como \"X\"."),
            ("Duplicar, en el detalle", "Baraja duplicada como \"X\". La copia está en Mis barajas."),
            ("Copiar enlace de una baraja", "Enlace de \"X\" copiado al portapapeles."),
            ("Copiar enlace de una sala", "Enlace de la sala copiado."),
            ("No se pudo copiar, en barajas", "No se pudo copiar el enlace. Revisa los permisos del navegador."),
            ("No se pudo copiar, en la sala", "No se pudo copiar. El enlace es …"),
            ("Reportar", "Reporte enviado. Gracias."),
        ],
    ),
    dict(
        id="tonos", grupo="Avisos y ventanas", sesion=1, tipo="Descuido",
        titulo="El color del aviso no siempre dice lo mismo",
        pasa="El verde es para lo que se creó o guardó, el violeta para lo que salió sin cambiar nada y el ámbar para lo que no se pudo.",
        propuesta="Aplicar esa regla en estos cuatro casos: sala cerrada en rojo, salir de la sala en violeta, resultado declarado en verde y lista no copiada en ámbar.",
        ejemplos=[
            ("Verde", "Sala cerrada."),
            ("Verde", "Saliste de la sala. («Sesión cerrada.» va en violeta)"),
            ("Violeta", "Resultado declarado. Falta que … lo confirme."),
            ("Violeta", "No se pudo copiar la lista: se descargó como archivo de texto."),
        ],
    ),
    dict(
        id="confirmaciones", grupo="Avisos y ventanas", sesion=1, tipo="Descuido",
        titulo="Las confirmaciones no siguen la misma fórmula",
        pasa="El botón dice «Borrar la baraja», pero en la sala dice solo «Cerrar» o «Salir». Lo que no tiene vuelta atrás se explica de tres formas, y al vaciar una baraja no se dice.",
        propuesta="El botón repite la acción del título completa. Lo definitivo termina siempre en «No se puede deshacer.»",
        recortes=[
            ("Sala", "confirmar-cerrar-sala", E, [360, 330, 560, 240]),
            ("Baraja", "confirmar-borrar", E, [440, 330, 560, 240]),
            ("Cuenta", "confirmar-borrar-cuenta", E, [440, 330, 560, 240]),
            ("Vaciar la baraja", "confirmar-vaciar", E, [440, 330, 560, 240]),
        ],
    ),
    dict(
        id="comillas", grupo="Avisos y ventanas", sesion=1, tipo="Decides tú",
        titulo="Los nombres van entre dos tipos de comillas",
        pasa="Los avisos y las confirmaciones usan \"X\". El borrador, Reportar, la ayuda y los documentos usan «X».",
        propuesta="Recomiendo «X» en todas partes, que ya es la de la ayuda y los documentos.",
        ejemplos=[
            ("Confirmar", "\"Dragones del norte\" se borra de este navegador…"),
            ("Recuperar borrador", "«Dragones del norte»"),
            ("Reportar", "Reportar «Dragones del norte»"),
        ],
    ),
    dict(
        id="lugar", grupo="Avisos y ventanas", sesion=2, tipo="Decides tú",
        titulo="El aviso flotante tapa botones y mensajes",
        pasa="En el teléfono cubre la X de la hoja, el título y el botón principal, sobre todo si se juntan tres. En la mesa cubre la punta de la alerta.",
        propuesta="Recomiendo que en el teléfono salgan abajo, sobre la barra de la baraja, y de a uno. En la mesa, bajo la alerta.",
        recortes=[
            ("Hoja de la baraja", "aviso-ambar", T, [0, 0, 412, 330]),
            ("Mis barajas", "avisos-verde-violeta-rojo", T, [0, 0, 412, 330]),
            ("Mesa", "mensaje-alerta-mano", E, [760, 100, 660, 190]),
        ],
    ),
    dict(
        id="duracion", grupo="Avisos y ventanas", sesion=2, tipo="Descuido",
        titulo="Un aviso largo dura lo mismo que uno corto",
        pasa="El tiempo depende del color y no del texto: 4 segundos los verdes y violetas, 4,5 los rojos y 6,5 los ámbar.",
        propuesta="El tiempo de hoy como mínimo, y más si el texto es largo: unos 60 ms por letra.",
        ejemplos=[
            ("6,5 s · 133 letras", "No se pudo guardar en tu cuenta lo último que cambiaste. Queda en este navegador y se sube la próxima vez que entres con esta cuenta."),
            ("6,5 s · 58 letras", "La baraja ya lleva 3 copias de Venus, el máximo permitido."),
        ],
    ),
    dict(
        id="ventanas", grupo="Avisos y ventanas", sesion=2, tipo="Descuido",
        titulo="Unas ventanas se cierran con la X y otras no",
        pasa="«Terminar el juego» lleva las dos cosas, X y Cancelar. Tocar el fondo cierra el detalle de una carta y la ayuda, pero no las ventanas de la mesa.",
        propuesta="Si la ventana pide decidir, botones, sin X y sin cerrar al tocar el fondo. Si solo muestra algo, X y también el fondo.",
        recortes=[
            ("Confirmar", "confirmar-borrar", E, [460, 320, 520, 260]),
            ("Reportar", "reportar", E, [460, 180, 520, 540]),
            ("Terminar el juego", "mesa-terminar", E, [380, 220, 520, 460]),
        ],
    ),
    dict(
        id="etiquetas", grupo="Avisos y ventanas", sesion=2, tipo="Descuido",
        titulo="Diez botones de icono no dicen qué hacen al apuntarlos",
        pasa="Los demás botones que son solo un icono muestran su nombre al dejar el cursor encima. Los lectores de pantalla sí los leen todos.",
        propuesta="La misma etiqueta en los diez.",
        ejemplos=[
            ("Cerrar (X)", "Detalle de una carta, ayuda, hoja de la baraja y avisos"),
            ("Más y menos", "Marcas y cantidad, en la mesa"),
            ("Otros", "Menú del teléfono y quitar un filtro"),
        ],
    ),
    # --- Medidas -----------------------------------------------------------
    dict(
        id="altura", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="El título de la página parte a tres alturas",
        pasa="Banlist parte 12 px más abajo que el resto, y la baraja, la sala y la práctica, 4 px.",
        propuesta="Todas a la altura del Catálogo.",
        recortes=[
            ("Catálogo", "catalogo", E, [0, 62, 440, 130]),
            ("Baraja", "baraja-propia", E, [0, 62, 440, 130]),
            ("Banlist", "documentos-banlist", E, [0, 62, 440, 130]),
        ],
    ),
    dict(
        id="contador", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="El total de una sección va pegado o en la otra punta",
        pasa="",
        propuesta="Pegado al título en las tres.",
        recortes=[
            ("Colección", "coleccion-tengo", E, ("titulo", "^Aliados", 0, 10, 460, 460, 60)),
            ("Baraja", "baraja-propia", E, ("titulo", "^Side deck", 0, 10, 460, 1400, 60)),
            ("Constructor", "constructor-con-baraja", E, ("titulo", "^Aliados", 0, 10, 300, 460, 60)),
        ],
    ),
    dict(
        id="titulos", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="El título de una tarjeta mide 16, 17 o 20 px",
        pasa="",
        propuesta="20 px en los paneles y 16 px en las tarjetas de una lista.",
        recortes=[
            ("Fe de Erratas · 17", "documentos-erratas", E, ("titulo", "^Caída del Sol", 0, 14, 420, 420, 70)),
            ("Novedades · 16", "novedades", E, ("titulo", "^Las Novedades", 0, 14, 420, 420, 70)),
            ("Cuenta · 20", "cuenta", E, ("titulo", "^Alias", 0, 14, 420, 420, 70)),
            ("Cuenta · 16", "cuenta", E, ("titulo", "^Borrar la cuenta", 0, 14, 420, 420, 70)),
        ],
    ),
    dict(
        id="campos", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="Los campos de texto tienen tres altos y dos fondos",
        pasa="También cambia la letra: 14 o 15 px.",
        propuesta="44 px de alto y letra de 14. Fondo oscuro si va dentro de un panel, y de panel si va sobre la página.",
        recortes=[
            ("Buscador · 44", "constructor-vacio", E, ("campo", "^Buscar", 0, 14, 350, 420, 90)),
            ("Nombre de la baraja · 48", "constructor-vacio", E, ("campo", "^Nombre", 0, 14, 420, 440, 90)),
            ("Alias · 36", "cuenta", E, [505, 280, 420, 70]),
            ("Comentario al reportar", "reportar", E, ("campo", "^$", -1, 14, 420, 520, 120)),
        ],
    ),
    dict(
        id="pastillas", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="Las pastillas tienen tres tamaños",
        pasa="",
        propuesta="24 px en todas, con la misma letra.",
        recortes=[
            ("Formato · 28", "baraja-propia", E, ("pastilla", "Estándar", 0, 14, 200, 260, 70)),
            ("Estado · 22", "barajas", E, ("pastilla", "Legal", 0, 14, 200, 260, 70)),
            ("Tipo y raza · 24", "carta-detalle", E, ("pastilla", "Aliado|Dragón", 0, 14, 330, 360, 70)),
            ("Novedad · 24", "novedades", E, ("pastilla", "Mejora", 0, 14, 260, 300, 70)),
        ],
    ),
    dict(
        id="cuenta", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="Los botones de Cuenta van a lados distintos",
        pasa="«Cerrar sesión» va a la derecha y «Actualizar ahora» a la izquierda.",
        propuesta="Los dos abajo a la izquierda, donde empieza el texto.",
        recortes=[("Tus datos y Guardado", "cuenta", E, [12, 205, 1400, 310])],
    ),
    dict(
        id="esqueleto", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="La Colección carga con otra forma que la que llega",
        pasa="Las filas aparecen sin fondo y al cargar se oscurecen de golpe.",
        propuesta="La silueta con el mismo fondo que las filas.",
        recortes=[
            ("Cargando", "coleccion-cargando", E, [12, 200, 700, 260]),
            ("Cargada", "coleccion-tengo", E, [12, 200, 700, 260]),
        ],
    ),
    dict(
        id="margen", grupo="Medidas", sesion=3, tipo="Descuido",
        titulo="Las cartas parten 2 px más adentro que el buscador",
        pasa="Pasa en el Catálogo y en el constructor. Las demás vistas sí quedan alineadas.",
        propuesta="Alinearlas con el buscador.",
        recortes=[
            ("Catálogo", "catalogo", E, [0, 200, 240, 180]),
            ("Mis barajas", "barajas", E, [0, 200, 240, 180]),
        ],
    ),
    # --- Piezas repetidas --------------------------------------------------
    dict(
        id="pasos", grupo="Piezas repetidas", sesion=4, tipo="Descuido",
        titulo="Los botones de sumar y quitar copias son dos piezas",
        pasa="Miden 36 y 44 px, cambian distinto al apuntarlos y el «+» de la carta va en violeta.",
        propuesta="Una sola pieza en los tres lugares.",
        recortes=[
            ("Colección", "coleccion-tengo", E, ("boton", "^Quitar una copia", 0, 14, 140, 140, 80)),
            ("Constructor, panel", "constructor-con-baraja", E, ("boton", "^Quitar una copia", 0, 14, 160, 160, 80)),
            ("Constructor, carta", "constructor-vacio", E, [26, 520, 150, 90]),
        ],
    ),
    dict(
        id="comunidad", grupo="Piezas repetidas", sesion=4, tipo="Descuido",
        titulo="La tarjeta de baraja está escrita dos veces",
        pasa="Comparten los estilos, pero la de la Comunidad es código aparte y ordena distinto los datos.",
        propuesta="Un solo componente, con el autor y los likes como añadidos.",
        recortes=[
            ("Mis barajas", "barajas", E, [12, 266, 480, 180]),
            ("Comunidad", "comunidad", E, [12, 270, 480, 180]),
            ("Mesa", "mesa-practica", E, [12, 230, 480, 180]),
        ],
    ),
    dict(
        id="cajas", grupo="Piezas repetidas", sesion=4, tipo="Descuido",
        titulo="Unas 30 cajas repiten a mano un estilo que ya existe",
        pasa="Hoy varias se ven igual, pero al cambiar el estilo compartido quedarían atrás. Entre ellas, la caja de los menús está escrita tres veces. Están marcadas «a mano» en Por componente.",
        propuesta="Que usen la pieza común, y una prueba que avise si aparece otra.",
    ),
    # --- Telefono y cabecera -----------------------------------------------
    dict(
        id="practica", grupo="Teléfono y cabecera", sesion=5, tipo="Descuido",
        titulo="La práctica en el teléfono no lleva título",
        pasa="Todas las páginas dicen dónde estás, menos esta.",
        propuesta="El mismo título que en escritorio, y debajo el aviso.",
        recortes=[
            ("Mesa", "mesa-entrada", T, [0, 0, 412, 330]),
            ("Práctica", "mesa-practica", T, [0, 0, 412, 330]),
        ],
    ),
    dict(
        id="barra", grupo="Teléfono y cabecera", sesion=5, tipo="Descuido",
        titulo="Los botones de Colección ocupan tres filas en el teléfono",
        pasa="Las otras vistas usan una sola fila.",
        propuesta="Dos filas: el buscador arriba, y abajo los botones junto al selector.",
        recortes=[
            ("Catálogo", "catalogo", T, [0, 60, 412, 360]),
            ("Constructor", "constructor-vacio", T, [0, 60, 412, 360]),
            ("Colección", "coleccion-tengo", T, [0, 60, 412, 360]),
        ],
    ),
    dict(
        id="fondo", grupo="Teléfono y cabecera", sesion=5, tipo="Decides tú",
        titulo="Solo la cabecera de una baraja lleva el arte de fondo",
        pasa="Pediste quitarlo de las tarjetas. Quedó en la cabecera, que ahora es la única con fondo.",
        propuesta="Recomiendo quitarlo también aquí.",
        recortes=[
            ("Baraja", "baraja-propia", E, [0, 62, 1425, 150]),
            ("Catálogo", "catalogo", E, [0, 62, 1425, 150]),
        ],
    ),
]
