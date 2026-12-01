import { SavedToast } from "@/components/admin/SavedToast";
import { requireUser } from "@/lib/admin/auth";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return (
    <>
      {children}
      <SavedToast />
    </>
  );
}
