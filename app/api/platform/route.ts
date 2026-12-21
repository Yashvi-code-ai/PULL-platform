import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { profileSchema, intentSchema, pullSchema, messageSchema, meetingSchema } from "@/lib/validation";
import { scoreMatch } from "@/lib/matching";

const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
const ok = (data: unknown, status = 200) => NextResponse.json({ data }, { status });
const parse = async (request: NextRequest) => request.json().catch(() => null);

export async function GET(request: NextRequest) {
  const auth = await requireUser(); if (!auth.user) return auth.response!;
  const { supabase, user } = auth;
  const resource = request.nextUrl.searchParams.get("resource");
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const id = request.nextUrl.searchParams.get("id");
  if (resource === "profile") {
    const target = id ?? user.id;
    const { data, error } = await supabase.from("profiles").select("*").eq("id", target).maybeSingle();
    if (error) return fail(error.message, 400); if(target!==user.id)await supabase.from("analytics_events").insert({user_id:user.id,event_name:"profile_viewed"}); return ok(data);
  }
  if (resource === "people") {
    const safeQ = q.replace(/[^a-zA-Z0-9 _.-]/g, "").slice(0, 80);
    let data: any[] | null = null; let error: any = null;
    if (safeQ) { const result = await supabase.rpc("search_people", { search_term: safeQ }); data = result.data; error = result.error; }
    else { const result = await supabase.from("profiles").select("id,username,full_name,avatar_url,bio,location,organization,role,skills,interests,industries,can_offer,looking_for,connection_types,availability,meeting_preference").eq("is_onboarded", true).eq("is_discoverable", true).neq("id", user.id).limit(60); data = result.data; error = result.error; }
    if (error) return fail(error.message);
    const { data: intent } = await supabase.from("intents").select("*").eq("user_id", user.id).eq("is_active", true).eq("status", "active").maybeSingle();
    const people = (data ?? []).map(p => ({ ...p, ...(intent ? scoreMatch(p, intent) : { score: null, reasons: [] }) })).sort((a,b)=>(b.score ?? 0)-(a.score ?? 0));
    return ok(people);
  }
  if (resource === "messages") {
    const conversationId = request.nextUrl.searchParams.get("conversation_id");
    if (!conversationId) return fail("Conversation id is required.");
    const { data, error } = await supabase.from("messages").select("*").eq("conversation_id", conversationId).order("created_at", { ascending: true }).limit(300);
    if (error) return fail(error.message); return ok(data);
  }
  const tableMap: Record<string,string> = { intents:"intents", pulls:"pull_requests", connections:"connections", conversations:"conversations", meetings:"meetings", notifications:"notifications", blocks:"blocks" };
  const table = resource ? tableMap[resource] : undefined;
  if (!table) return fail("Unknown resource",404);
  let query = supabase.from(table).select("*");
  if (resource === "intents") query = query.eq("user_id",user.id).order("created_at",{ascending:false});
  if (resource === "pulls") query = query.or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).order("created_at",{ascending:false});
  if (resource === "connections") query = query.or(`user_a.eq.${user.id},user_b.eq.${user.id}`);
  if (resource === "conversations") query = query.or(`user_a.eq.${user.id},user_b.eq.${user.id}`).order("updated_at",{ascending:false});
  if (resource === "meetings") query = query.or(`proposer_id.eq.${user.id},recipient_id.eq.${user.id}`).order("scheduled_at",{ascending:true});
  if (resource === "notifications") query = query.eq("user_id",user.id).order("created_at",{ascending:false}).limit(50);
  if (resource === "blocks") query = query.eq("blocker_id",user.id).order("created_at",{ascending:false});
  const { data, error } = await query; if (error) return fail(error.message);
  if (resource === "conversations" && data?.length) {
    const ids = data.map((c:any)=>c.id);
    const { data: messages } = await supabase.from("messages").select("conversation_id,body,sender_id,created_at,read_at").in("conversation_id",ids).order("created_at",{ascending:false});
    return ok(data.map((c:any)=>({...c,last_message:(messages??[]).find((m:any)=>m.conversation_id===c.id)??null})));
  }
  return ok(data);
}

export async function POST(request: NextRequest) {
  const auth = await requireUser(); if (!auth.user) return auth.response!;
  const { supabase, user } = auth; const resource = request.nextUrl.searchParams.get("resource");
  const { data: allowed, error: limitError } = await supabase.rpc("consume_rate_limit", { p_bucket: "platform_mutations", p_limit: 90, p_window_seconds: 60 });
  if (limitError) return fail("Rate limit service unavailable.", 503); if (!allowed) return fail("Too many requests. Please wait a minute and try again.", 429);
  const body = await parse(request); if (!body) return fail("Invalid JSON body");
  if (resource === "profile") {
    const result = profileSchema.safeParse(body); if (!result.success) return fail(result.error.issues[0]?.message ?? "Invalid profile");
    const { data,error } = await supabase.from("profiles").upsert({ ...result.data,id:user.id }).select().single();
    if (error) return fail(error.message); if(result.data.is_onboarded) await supabase.from("analytics_events").insert({user_id:user.id,event_name:"onboarding_completed"}); return ok(data);
  }
  if (resource === "intents") {
    const result = intentSchema.safeParse(body); if (!result.success) return fail(result.error.issues[0]?.message ?? "Invalid intent");
    if (result.data.is_active) await supabase.from("intents").update({is_active:false}).eq("user_id",user.id);
    const {data,error}=await supabase.from("intents").insert({...result.data,user_id:user.id}).select().single();
    if(error)return fail(error.message); await supabase.from("analytics_events").insert({user_id:user.id,event_name:"intent_created"}); return ok(data,201);
  }
  if (resource === "pulls") {
    const result=pullSchema.safeParse(body); if(!result.success)return fail(result.error.issues[0]?.message??"Invalid Pull");
    if(result.data.receiver_id===user.id)return fail("You cannot Pull yourself.");
    const {data,error}=await supabase.from("pull_requests").insert({sender_id:user.id,...result.data}).select().single();
    if(error)return fail(error.code==="23505"?"You have already sent a Pull to this person.":error.message);
    await supabase.from("notifications").insert({user_id:result.data.receiver_id,actor_id:user.id,type:"pull_received",title:"Someone Pulled you",body:result.data.message??"You have a new connection request.",entity_id:data.id});
    await supabase.from("analytics_events").insert({user_id:user.id,event_name:"pull_sent"});
    return ok(data,201);
  }
  if(resource==="accept-pull"){
    const pullId=String(body.id??""); if(!pullId)return fail("Pull id is required.");
    const {data,error}=await supabase.rpc("accept_pull",{p_pull_id:pullId});
    if(error)return fail(error.message); await supabase.from("analytics_events").insert({user_id:user.id,event_name:"pull_accepted"}); return ok({conversation_id:data});
  }
  if(resource==="messages"){
    const result=messageSchema.safeParse(body);if(!result.success)return fail(result.error.issues[0]?.message??"Invalid message");
    const {data,error}=await supabase.from("messages").insert({...result.data,sender_id:user.id}).select().single();
    if(error)return fail(error.message);
    const {data:conversation}=await supabase.from("conversations").select("user_a,user_b").eq("id",result.data.conversation_id).single();
    if(conversation){const receiver=conversation.user_a===user.id?conversation.user_b:conversation.user_a;await supabase.from("notifications").insert({user_id:receiver,actor_id:user.id,type:"new_message",title:"New message",body:"You received a message.",entity_id:data.id});}
    await supabase.from("analytics_events").insert({user_id:user.id,event_name:"message_sent"});return ok(data,201);
  }
  if(resource==="meetings"){
    const result=meetingSchema.safeParse(body);if(!result.success)return fail(result.error.issues[0]?.message??"Invalid meeting");
    if(new Date(result.data.scheduled_at)<=new Date())return fail("Choose a future date and time.");
    const {data,error}=await supabase.from("meetings").insert({...result.data,proposer_id:user.id}).select().single();
    if(error)return fail(error.message);
    await supabase.from("notifications").insert({user_id:result.data.recipient_id,actor_id:user.id,type:"meeting_proposed",title:"Quick Meet proposed",body:"Someone would like to schedule a quick meet.",entity_id:data.id});
    await supabase.from("analytics_events").insert({user_id:user.id,event_name:"meet_proposed"});return ok(data,201);
  }
  if(resource==="passes"){
    if(typeof body.passed_user_id!=="string")return fail("Profile to pass is required.");
    const {error}=await supabase.from("passes").insert({user_id:user.id,passed_user_id:body.passed_user_id});
    if(error)return fail(error.message);return ok({passed:true},201);
  }
  if(resource==="reports"){
    const {data,error}=await supabase.from("reports").insert({reporter_id:user.id,reported_id:body.reported_id,reason:body.reason,details:body.details??""}).select().single();
    if(error)return fail(error.message);return ok(data,201);
  }
  if(resource==="blocks"){
    if(!body.blocked_id)return fail("Blocked user is required.");
    const {error}=await supabase.from("blocks").insert({blocker_id:user.id,blocked_id:body.blocked_id});
    if(error)return fail(error.message);
    const [a,b]=[user.id,String(body.blocked_id)].sort();
    await supabase.from("connections").delete().eq("user_a",a).eq("user_b",b);
    await supabase.from("conversations").delete().eq("user_a",a).eq("user_b",b);
    return ok({blocked:true},201);
  }
  return fail("Unknown resource",404);
}

export async function PATCH(request: NextRequest) {
  const auth=await requireUser();if(!auth.user)return auth.response!;
  const {supabase,user}=auth;const resource=request.nextUrl.searchParams.get("resource");const {data:allowed,error:limitError}=await supabase.rpc("consume_rate_limit",{p_bucket:"platform_mutations",p_limit:90,p_window_seconds:60});if(limitError)return fail("Rate limit service unavailable.",503);if(!allowed)return fail("Too many requests. Please wait a minute and try again.",429);const body=await parse(request);if(!body)return fail("Invalid JSON body");
  if(resource==="profile"){
    const result=profileSchema.partial().safeParse(body);if(!result.success)return fail(result.error.issues[0]?.message??"Invalid profile");
    const {data,error}=await supabase.from("profiles").update(result.data).eq("id",user.id).select().single();if(error)return fail(error.message);return ok(data);
  }
  if(resource==="intents"){
    const {id,...values}=body;if(typeof id!=="string")return fail("Intent id is required.");
    const result=intentSchema.partial().safeParse(values);if(!result.success)return fail(result.error.issues[0]?.message??"Invalid intent");
    if(result.data.is_active)await supabase.from("intents").update({is_active:false}).eq("user_id",user.id);
    const {data,error}=await supabase.from("intents").update(result.data).eq("id",id).eq("user_id",user.id).select().single();if(error)return fail(error.message);return ok(data);
  }
  if(resource==="pulls"){
    const {id,status}=body;if(typeof id!=="string"||!["declined","cancelled"].includes(status))return fail("Invalid Pull update.");
    const {data,error}=await supabase.from("pull_requests").update({status}).eq("id",id).or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).select().single();if(error)return fail(error.message);return ok(data);
  }
  if(resource==="meetings"){
    const {id,...values}=body;if(typeof id!=="string")return fail("Meeting id is required.");
    const allowed:Record<string,unknown>={};for(const k of ["status","scheduled_at","duration_minutes","message","meeting_url"])if(k in values)allowed[k]=values[k];
    const {data,error}=await supabase.from("meetings").update(allowed).eq("id",id).or(`proposer_id.eq.${user.id},recipient_id.eq.${user.id}`).select().single();if(error)return fail(error.message);
    const recipient=data.proposer_id===user.id?data.recipient_id:data.proposer_id;
    if(data.status==="completed")await supabase.from("analytics_events").insert({user_id:user.id,event_name:"meet_completed"});
    if(data.status==="accepted"||data.status==="declined")await supabase.from("notifications").insert({user_id:recipient,actor_id:user.id,type:data.status==="accepted"?"meeting_accepted":"meeting_declined",title:data.status==="accepted"?"Quick Meet accepted":"Quick Meet declined",body:"Your meeting request was updated.",entity_id:data.id});
    else if(values.scheduled_at)await supabase.from("notifications").insert({user_id:recipient,actor_id:user.id,type:"meeting_proposed",title:"Quick Meet rescheduled",body:"A Quick Meet proposal has a new time.",entity_id:data.id});
    return ok(data);
  }
  if(resource==="notifications"){
    const query=supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id);
    if(body.all!==true){if(typeof body.id!=="string")return fail("Notification id required.");query.eq("id",body.id);}
    const {error}=await query;if(error)return fail(error.message);return ok({updated:true});
  }
  if(resource==="messages"){
    if(typeof body.conversation_id!=="string")return fail("Conversation id required.");
    const {error}=await supabase.from("messages").update({read_at:new Date().toISOString()}).eq("conversation_id",body.conversation_id).neq("sender_id",user.id).is("read_at",null);
    if(error)return fail(error.message);return ok({read:true});
  }
  return fail("Unknown resource",404);
}

export async function DELETE(request: NextRequest) {
  const auth=await requireUser();if(!auth.user)return auth.response!;
  const {supabase,user}=auth;const resource=request.nextUrl.searchParams.get("resource");const id=request.nextUrl.searchParams.get("id");const {data:allowed,error:limitError}=await supabase.rpc("consume_rate_limit",{p_bucket:"platform_mutations",p_limit:90,p_window_seconds:60});if(limitError)return fail("Rate limit service unavailable.",503);if(!allowed)return fail("Too many requests. Please wait a minute and try again.",429);
  if(resource==="intents"&&id){const {error}=await supabase.from("intents").delete().eq("id",id).eq("user_id",user.id);if(error)return fail(error.message);return ok({deleted:true});}
  if(resource==="blocks"&&id){const {error}=await supabase.from("blocks").delete().eq("blocker_id",user.id).eq("blocked_id",id);if(error)return fail(error.message);return ok({unblocked:true});}
  if(resource==="connections"&&id){
    const {data:connection}=await supabase.from("connections").select("user_a,user_b").eq("id",id).maybeSingle();
    const {error}=await supabase.from("connections").delete().eq("id",id);if(error)return fail(error.message);
    if(connection){const other=connection.user_a===user.id?connection.user_b:connection.user_a;const a=connection.user_a;const b=connection.user_b;await supabase.from("conversations").delete().eq("user_a",a).eq("user_b",b);await supabase.from("notifications").insert({user_id:other,actor_id:user.id,type:"connection_removed",title:"A connection was removed",body:"A connection is no longer active."});}
    return ok({removed:true});
  }
  return fail("Unknown resource or missing id",404);
}
