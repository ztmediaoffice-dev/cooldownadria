import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { currentUser } from "@/lib/admin/auth";

export default async function Page() {
  if (await currentUser()) redirect("/admin");
  return (
    <div className="adm-login">
      <Image src="/logo.svg" alt="Cooldown Adria" width={120} height={62} priority />
      <LoginForm />
    </div>
  );
}
