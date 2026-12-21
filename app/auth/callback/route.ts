import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: Request) {
 const url=new URL(request.url);const code=url.searchParams.get("code");const candidate=url.searchParams.get("next")??"/dashboard";let next=candidate.startsWith("/")&&!candidate.startsWith("//")?candidate:"/dashboard";
 if(code){const supabase=await createClient();const {error}=await supabase.auth.exchangeCodeForSession(code);if(!error){if(next==="/onboarding"){const {data:{user}}=await supabase.auth.getUser();if(user){const {data:profile}=await supabase.from("profiles").select("is_onboarded").eq("id",user.id).maybeSingle();if(profile?.is_onboarded)next="/dashboard";}}return NextResponse.redirect(new URL(next,url.origin));}}
 return NextResponse.redirect(new URL("/auth?error=confirmation",url.origin));
}
