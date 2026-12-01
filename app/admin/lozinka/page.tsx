import Image from "next/image";
import { PasswordForm } from "@/components/admin/LoginForm";

export default function Page() {
  return (
    <div className="adm-login">
      <Image src="/logo.svg" alt="Cooldown Adria" width={120} height={62} priority />
      <PasswordForm />
    </div>
  );
}
