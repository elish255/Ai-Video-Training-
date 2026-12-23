import { adminDb } from "@/lib/supabase/admin";
import { createPaymentEmailAlias } from "@/lib/email-alias";

export type AdminStudent = { id:string; full_name:string; email:string; username:string; phone:string|null; created_at:string; group:"not_active"|"15000"|"30000"|"50000"; paid_amount:number|null; package_name:string|null };

export async function getAdminStudents(): Promise<AdminStudent[]> {
  const [{data:profiles,error:profileError},{data:payments,error:paymentError}] = await Promise.all([
    adminDb.from("avt_profiles").select("id,full_name,phone,created_at").order("created_at",{ascending:false}),
    adminDb.from("avt_payments").select("user_id,amount_tzs,phone,status,created_at,package_id").order("created_at",{ascending:false})
  ]);
  if(profileError) throw new Error("Imeshindikana kusoma akaunti za wanafunzi.");
  if(paymentError) throw new Error("Imeshindikana kusoma taarifa za malipo.");
  const packagesResult = await adminDb.from("avt_packages").select("id,name,price_tzs");
  if(packagesResult.error) throw new Error("Imeshindikana kusoma vifurushi.");
  const packageMap = new Map((packagesResult.data||[]).map((p:any)=>[p.id,p]));
  const paymentByUser = new Map<string,any>();
  const successfulByUser = new Map<string,any>();
  for(const payment of payments||[]){
    if(!paymentByUser.has(payment.user_id)) paymentByUser.set(payment.user_id,payment);
    if(payment.status === "success" && !successfulByUser.has(payment.user_id)) successfulByUser.set(payment.user_id,payment);
  }
  const authUsers:any[]=[];
  for(let page=1;page<=10;page++){
    const {data,error}=await adminDb.auth.admin.listUsers({page,perPage:1000});
    if(error) throw new Error("Imeshindikana kusoma email za watumiaji.");
    authUsers.push(...(data.users||[]));
    if(!data.users || data.users.length<1000) break;
  }
  const authMap=new Map(authUsers.map(u=>[u.id,u]));
  return (profiles||[]).map((profile:any)=>{
    const auth:any=authMap.get(profile.id);
    const payment=paymentByUser.get(profile.id);
    const paid=successfulByUser.get(profile.id);
    const pkg:any=paid?packageMap.get(paid.package_id):null;
    const amount=paid?Number(paid.amount_tzs):null;
    const group=amount===15000?"15000":amount===30000?"30000":amount===50000?"50000":"not_active";
    const email=auth?.email||createPaymentEmailAlias(profile.full_name||auth?.user_metadata?.full_name||"",profile.id);
    const metadataUsername=String(auth?.user_metadata?.username||"").trim();
    const username=metadataUsername || (email.includes("@")?email.split("@")[0]:profile.full_name||"student");
    return {id:profile.id,full_name:profile.full_name||"",email,username,phone:profile.phone||payment?.phone||null,created_at:profile.created_at,group,paid_amount:amount,package_name:pkg?.name||null};
  });
}
