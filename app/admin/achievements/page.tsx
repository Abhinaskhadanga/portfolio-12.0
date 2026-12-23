import Studio from "@/components/Studio";
import OwnerSession from "@/components/OwnerSession";
export const dynamic = "force-dynamic";
export const metadata = { title: "Portfolio studio · Edit mode" };
export default function Page() {
  return (
    <OwnerSession>
      <Studio />
    </OwnerSession>
  );
}
