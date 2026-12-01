import { Nav } from "@/components/admin/Nav";
import { SavedToast } from "@/components/admin/SavedToast";
import { requireUser } from "@/lib/admin/auth";
import { openInquiries } from "@/lib/admin/data";

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireUser();
  const open = await openInquiries();
  return (
    <>
      <div className="adm-page">{children}</div>
      <SavedToast />
      <Nav open={open} />
    </>
  );
}
