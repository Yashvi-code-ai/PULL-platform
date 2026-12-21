import {NextResponse} from "next/server";
import {createClient as createSessionClient} from "@/lib/supabase/server";
import {createClient as createAdminClient} from "@supabase/supabase-js";
export async function DELETE(){
 const session=await createSessionClient();const {data:{user},error}=await session.auth.getUser();
 if(error||!user)return NextResponse.json({error:"Authentication required"},{status:401});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return NextResponse.json({error:"Account deletion is not configured. The administrator must set SUPABASE_SERVICE_ROLE_KEY."},{status:503});
 const admin=createAdminClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
 const {error:deleteError}=await admin.auth.admin.deleteUser(user.id);
 if(deleteError)return NextResponse.json({error:deleteError.message},{status:400});
 await session.auth.signOut();return NextResponse.json({data:{deleted:true}});
}
