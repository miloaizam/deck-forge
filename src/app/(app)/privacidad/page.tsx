import type { Metadata } from "next";
import Link from "next/link";

import { MESA_ACTIVA } from "@/lib/mesa/activa";
import { ENLACE, TITULO_PAGINA, TITULO_PANEL } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Políticas de privacidad",
  description: "Qué guarda DeckForge, dónde, quién lo ve y cómo borrarlo.",
};

const SECCION = "border-line border-t pt-6";
const TEXTO = "text-muted mt-2 space-y-2 leading-relaxed";

/**
 * Lo que se guarda y quien lo ve, contado para quien juega. Si cambia lo que
 * guarda la cuenta (supabase/esquema.sql y mesa.sql) o lo que se muestra en
 * la Comunidad o la mesa, se cambia aqui en el mismo commit. Lo de la mesa
 * sale solo con la mesa encendida (`MESA_ACTIVA`).
 */
export default function PrivacidadPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Políticas de privacidad</p>
      <h1 className={TITULO_PAGINA}>Qué se guarda y quién lo ve</h1>
      <p className="text-muted mt-2 leading-relaxed">
        Sin cookies ni publicidad. Esto es todo lo que DeckForge guarda, y dónde.
      </p>

      {/* El ancho de lectura del texto corrido (DESIGN.md §4). */}
      <div className="mt-6 flex max-w-[54ch] flex-col gap-6">
        <section>
          <h2 className={TITULO_PANEL}>Sin iniciar sesión</h2>
          <div className={TEXTO}>
            <p>
              Puedes ver el catálogo, los documentos y la Comunidad sin iniciar sesión. El
              tema que elijas y el borrador del constructor se guardan solo en{" "}
              <strong className="text-ink">este navegador</strong>.
            </p>
            <p>
              Las barajas y colecciones que compartes por enlace van dentro del mismo
              enlace y no pasan por ningún servidor.
            </p>
            <p>
              Para mostrar las cartas más usadas, la portada pide a Supabase la lista de
              la Comunidad. Ese pedido no lleva nada tuyo.
            </p>
            <p>El sitio no usa cookies, publicidad ni estadísticas de visitas.</p>
          </div>
        </section>

        <section className={SECCION}>
          <h2 className={TITULO_PANEL}>Con tu cuenta</h2>
          <div className={TEXTO}>
            <p>
              Tu cuenta se crea al iniciar sesión con Google. Los datos se guardan en{" "}
              <strong className="text-ink">Supabase</strong>, en servidores ubicados en
              São Paulo (Brasil):
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                Tu <strong className="text-ink">correo y tu nombre de Google</strong>,
                para identificarte. Nunca se muestran a nadie.
              </li>
              <li>
                Tu <strong className="text-ink">alias</strong>, que es el nombre que se ve
                en tus barajas públicas.
              </li>
              <li>
                Tu <strong className="text-ink">foto de perfil</strong>, si pones una. Se
                guarda achicada, de 128 × 128 píxeles.
              </li>
              <li>
                Tus <strong className="text-ink">barajas y tu colección</strong>: qué
                cartas tienen, cuántas copias, y el nombre y la nota de cada baraja.
              </li>
              <li>
                Tus <strong className="text-ink">likes, las barajas que guardaste</strong>{" "}
                de la Comunidad y tus <strong className="text-ink">reportes</strong>.
              </li>
              {MESA_ACTIVA && (
                <li>
                  Si juegas en la <strong className="text-ink">Mesa</strong>, mientras
                  dura la serie: la baraja con que entraste (con tus cambios del side), la
                  semilla con que se barajó y lo que se ve sobre la mesa, para volver a
                  ella si se corta. Al terminar la serie se borra todo, y una sala donde
                  no queda nadie conectado se borra a los 15 minutos.
                </li>
              )}
            </ul>
            <p>
              Google solo confirma tu identidad al iniciar sesión. DeckForge no le envía
              ningún dato.
            </p>
          </div>
        </section>

        <section className={SECCION}>
          <h2 className={TITULO_PANEL}>Quién ve qué</h2>
          <div className={TEXTO}>
            <p>
              Tus barajas son <strong className="text-ink">privadas</strong>, salvo las
              que publiques. Cualquiera puede ver una baraja pública, con tu alias, tu
              foto de perfil, su nombre, su nota y sus cartas.
            </p>
            {MESA_ACTIVA && (
              <p>
                En la Mesa, tu rival ve tu alias y lo que juegas sobre la mesa. Nunca ve
                tu mano ni la lista de tu baraja, salvo las cartas que muestres.
              </p>
            )}
            <p>
              De los likes y las copias solo se muestra el total. Los reportes solo los ve
              quien administra el sitio.
            </p>
            <p>Tus datos no se venden ni se comparten con nadie.</p>
          </div>
        </section>

        <section className={SECCION}>
          <h2 className={TITULO_PANEL}>Cómo borrarlo</h2>
          <div className={TEXTO}>
            <p>
              Desde{" "}
              <Link href="/cuenta" className={ENLACE}>
                tu cuenta
              </Link>
              , con «Borrar mi cuenta», se borran al instante tu cuenta y todos sus datos,
              foto incluida, y también lo de este navegador. «Quitar foto» borra solo la
              foto. Al cerrar sesión, tus barajas, tu colección y el borrador del
              constructor se borran de este navegador (siguen en tu cuenta), así que quien
              lo use después no los ve. Si en ese momento no se pudo guardar lo último en
              tu cuenta, queda en el navegador hasta que vuelvas a entrar; si entra otra
              cuenta antes, se borra sin pasarse a ella.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
