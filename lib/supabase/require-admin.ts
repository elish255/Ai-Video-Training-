import { createClient } from "@/lib/supabase/server";
import { adminDb } from "@/lib/supabase/admin";
import { NextResponse } from "next/server";
export async function requireAdmin(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return {error:NextResponse.json({error:"Tafadhali ingia kwanza."},{status:401})};const {data:profile}=await adminDb.from("avt_profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")return {error:NextResponse.json({error:"Huna ruhusa ya msimamizi."},{status:403})};return {user};}
