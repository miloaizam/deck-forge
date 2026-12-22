import type { Metadata } from "next";

import { CuentaEsqueleto, CuentaView } from "@/components/nube/CuentaView";
import { RequiereCuenta } from "@/components/nube/RequiereCuenta";
import { TITULO_PAGINA } from "@/lib/ui";

export const metadata: Metadata = {
  title: "Tu cuenta",
  description:
    "Guarda tus barajas y tu colección en tu cuenta y tenlas en cualquier dispositivo.",
  // Una pagina de cada usuario: no tiene nada que indexar.
  robots: { index: false },
};

export default function CuentaPage() {
  return (
    <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 pt-7 pb-10 sm:px-6">
      <p className="eyebrow mb-2">Tu cuenta</p>
      <h1 className={TITULO_PAGINA}>Perfil y datos guardados</h1>
      <p className="text-muted mt-2 leading-relaxed">
        Tu alias, tu foto, y tus barajas y tu colección en cualquier dispositivo.
      </p>
      <div className="mt-6">
        <RequiereCuenta
          para="tener tus barajas en cualquier equipo"
          esqueleto={<CuentaEsqueleto />}
        >
          <CuentaView />
        </RequiereCuenta>
      </div>
    </main>
  );
}
