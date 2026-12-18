import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/auth?error=confirmation", request.url));

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  if (exchangeError) return NextResponse.redirect(new URL("/auth?error=confirmation", request.url));

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: memberships } = await supabase
      .from("organization_members").select("organization_id").limit(1);
    if (!memberships?.length) {
      const businessName = String(user.user_metadata?.business_name ?? "").trim();
      if (businessName) {
        await supabase.rpc("create_organization", { org_name: businessName, org_type: "other" });
      }
    }
  }
  return NextResponse.redirect(new URL("/dashboard", request.url));
}
