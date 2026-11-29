import { BarraInferior } from "@/components/app/BarraInferior";
import { getCotorra } from "@/lib/sessio";

/** Layout de l'app privada: només hi entren les 8 cotorres. */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await getCotorra();
  return (
    <>
      <main className="mx-auto w-full max-w-md flex-1 px-4 pt-4 pb-28">{children}</main>
      <BarraInferior />
    </>
  );
}
