import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { getAdminStudents } from "@/lib/admin-users";
export const runtime="nodejs";
export async function GET(){try{const auth=await requireAdmin();if(auth.error)return auth.error;const users=await getAdminStudents();return NextResponse.json({users,counts:{not_active:users.filter(u=>u.group==="not_active").length,"15000":users.filter(u=>u.group==="15000").length,"30000":users.filter(u=>u.group==="30000").length,"50000":users.filter(u=>u.group==="50000").length}});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Hitilafu ya server."},{status:500});}}
