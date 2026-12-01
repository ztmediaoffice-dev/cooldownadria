import { NextResponse, type NextRequest } from "next/server";

// Trajna prijava u panel: preglednik pamti kolačić najviše 400 dana, pa ga svaka posjeta produžuje.
// Ovdje se ne provjerava pristup; to radi requireUser u svakoj stranici i akciji.
export function proxy(req: NextRequest) {
  const res = NextResponse.next();
  const t = req.cookies.get("cda_s")?.value;
  if (t && req.method === "GET" && !req.headers.get("next-router-prefetch")) {
    res.cookies.set("cda_s", t, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/admin",
      maxAge: 400 * 24 * 60 * 60,
    });
  }
  return res;
}

export const config = { matcher: ["/admin", "/admin/kontakti/:path*", "/admin/upiti", "/admin/brojevi", "/admin/postavke"] };
