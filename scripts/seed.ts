import {createClient} from "@supabase/supabase-js";
const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.SUPABASE_SERVICE_ROLE_KEY;const password=process.env.PULL_DEMO_PASSWORD;
if(!url||!key||!password)throw new Error("Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and PULL_DEMO_PASSWORD before seeding.");
const supabase=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
const people=[
 {email:"riya@pull.demo",username:"riyasharma",full_name:"Riya Sharma",role:"Product Designer",location:"Dehradun, India",organization:"Independent",bio:"Designing useful products and turning early ideas into experiences people love.",skills:["Figma","UI/UX","Prototyping"],interests:["Startups","Design","Education"],can_offer:["Product design","User research"],looking_for:["Collaborator","Developer"],connection_types:["Collaborator","Project partner"],availability:"Weekends",meeting_preference:"Either"},
 {email:"aarav@pull.demo",username:"aaravmehta",full_name:"Aarav Mehta",role:"Full-stack Developer",location:"Delhi, India",organization:"Student builder",bio:"I like shipping practical tools, learning in public and building with curious people.",skills:["React","TypeScript","Node.js"],interests:["Startups","Open source","AI"],can_offer:["Frontend","Backend"],looking_for:["Designer","Co-founder"],connection_types:["Co-founder","Project partner"],availability:"Evenings",meeting_preference:"Remote"},
 {email:"kabir@pull.demo",username:"kabirsingh",full_name:"Kabir Singh",role:"AI / ML Engineer",location:"Dehradun, India",organization:"University",bio:"Exploring machine learning and human-centred applications of AI.",skills:["Python","Machine Learning","Data"],interests:["AI","Research","Education"],can_offer:["ML prototyping","Data analysis"],looking_for:["Project partner","Mentor"],connection_types:["Collaborator","Mentor"],availability:"Flexible",meeting_preference:"Either"},
 {email:"ananya@pull.demo",username:"ananyagupta",full_name:"Ananya Gupta",role:"Growth & Marketing",location:"Mumbai, India",organization:"Creator",bio:"Helping early teams understand their audience and tell better stories.",skills:["Marketing","Writing","Strategy"],interests:["Creator economy","Startups","Media"],can_offer:["Growth strategy","Content"],looking_for:["Founder","Designer"],connection_types:["Collaborator","Networking"],availability:"Weekends",meeting_preference:"Remote"},
];
async function main(){
for(const p of people){let userId:string|undefined;const {data:listed}=await supabase.auth.admin.listUsers({page:1,perPage:1000});userId=listed.users.find(u=>u.email===p.email)?.id;
 if(!userId){const {data,error}=await supabase.auth.admin.createUser({email:p.email,password,email_confirm:true,user_metadata:{full_name:p.full_name,username:p.username}});if(error)throw error;userId=data.user.id;}
 if(!userId)throw new Error("Could not resolve demo user ID.");
 const {email: _email, ...profile}=p; const {error}=await supabase.from("profiles").upsert({...profile,id:userId,is_onboarded:true});if(error)throw error;
 const title=p.role.includes("Designer")?"Looking for a builder to collaborate on a product idea":p.role.includes("Developer")?"Looking for a product designer for a weekend build":p.role.includes("AI")?"Looking for people exploring practical AI projects":"Looking for early-stage teams who need a growth partner";
 const {data:intent}=await supabase.from("intents").select("id").eq("user_id",userId).limit(1).maybeSingle();
 if(!intent){const {error:intentError}=await supabase.from("intents").insert({user_id:userId,title,description:"Open to meeting thoughtful people who want to learn, build and make progress together.",person_needed:"Collaborator",skills:p.skills.slice(0,2),category:"Project",location_preference:"Anywhere",meeting_preference:"Either",status:"active",is_active:true});if(intentError)throw intentError;}
 console.log("Seeded",p.email);
}
console.log("Demo users seeded. Sign in with their email and PULL_DEMO_PASSWORD.");
}
main().catch(error=>{console.error(error);process.exitCode=1;});
