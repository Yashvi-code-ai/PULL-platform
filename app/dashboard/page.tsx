import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "./dashboard-client";
export default async function DashboardPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth");
 const {data:profile}=await supabase.from("profiles").select("*").eq("id",user.id).maybeSingle();
 if(!profile?.is_onboarded)redirect("/onboarding");
 return <DashboardClient initialProfile={profile}/>;
}
