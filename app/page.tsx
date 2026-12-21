"use client";

import { useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowRight, Bell, CalendarDays, Check, CheckCheck,
  ChevronDown, CircleHelp, Clock3, Compass, Filter, Flame, Hash, Home,
  Layers3, LogOut, MessageCircle, MoreHorizontal, Plus, Search, Send,
  Settings2, ShieldCheck, Sparkles, Users, Video, X, Zap
} from "lucide-react";

type Person = { name: string; role: string; school: string; skills: string[]; score: number; availability: string; initials: string; color: string; reason: string[] };
type Pull = { title: string; category: string; timing: string; people: number; skills: string[]; score: number; owner: string; urgent?: boolean };

const people: Person[] = [
  { name:"Riya Sharma", role:"UI/UX Designer", school:"Graphic Era University", skills:["Figma","UI/UX","Branding"], score:94, availability:"This weekend", initials:"RS", color:"lilac", reason:["Has the exact design skills you need","Available this weekend","Interested in hackathons","4 successful collaborations"] },
  { name:"Aarav Mehta", role:"Full-stack Developer", school:"UPES", skills:["React","Node.js","TypeScript"], score:91, availability:"Available now", initials:"AM", color:"peach", reason:["Strong React and API experience","Same campus network","Open to weekend projects","Built 3 student products"] },
  { name:"Kabir Singh", role:"AI / ML Engineer", school:"Graphic Era University", skills:["Python","Machine Learning","TensorFlow"], score:88, availability:"Evenings", initials:"KS", color:"mint", reason:["Matches your AI/ML requirement","Same university","Available for hackathons","2 completed collaborations"] },
  { name:"Ananya Gupta", role:"Product & Marketing", school:"DIT University", skills:["Strategy","Pitching","Growth"], score:84, availability:"Weekends", initials:"AG", color:"blue", reason:["Complements a technical team","Interested in startups","Strong communication endorsements"] },
];

const initialPulls: Pull[] = [
  { title:"Need a UI/UX designer for Hackathon", category:"Hackathon", timing:"This weekend", people:3, skills:["Figma","UI/UX"], score:92, owner:"Aarav Mehta" },
  { title:"Building an AI study companion", category:"Startup", timing:"Starting this week", people:2, skills:["React","Python"], score:87, owner:"Meera Kapoor" },
  { title:"DSA accountability partner", category:"Study", timing:"Weekday evenings", people:1, skills:["DSA","C++"], score:81, owner:"Ishaan Verma" },
];

const nav = [
  { id:"home", label:"Home", icon:Home }, { id:"discover", label:"Discover", icon:Compass },
  { id:"create", label:"Create a PULL", icon:Plus }, { id:"teams", label:"Teams", icon:Users },
  { id:"messages", label:"Messages", icon:MessageCircle }, { id:"notifications", label:"Notifications", icon:Bell },
  { id:"profile", label:"Profile", icon:Layers3 },
];

function Avatar({ person, size="md" }: { person: Pick<Person,"initials"|"color">; size?: "sm"|"md"|"lg" }) {
  return <div className={\`avatar \${person.color} \${size}\`}>{person.initials}</div>;
}
function Tag({ children, tone="" }: { children: React.ReactNode; tone?: string }) { return <span className={\`tag \${tone}\`}>{children}</span>; }
function SectionTitle({ title, action }: { title:string; action?:string }) { return <div className="section-title"><h2>{title}</h2>{action && <button className="text-button">{action}<ArrowRight size={14}/></button>}</div>; }

export default function Page() {
  const [active, setActive] = useState("home");
  const [intent, setIntent] = useState("");
  const [pulls, setPulls] = useState(initialPulls);
  const [showCreate, setShowCreate] = useState(false);
  const [showMeet, setShowMeet] = useState(false);
  const [showWhy, setShowWhy] = useState<string|null>(null);
  const [interested, setInterested] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState(["Hey! I saw your PULL for the weekend hackathon.","I’d love to help with the product design. Want to do a quick meet?"]);
  const [task, setTask] = useState("");
  const [tasks, setTasks] = useState([{name:"Finalize problem statement",status:"Done"},{name:"Create first wireframes",status:"Doing"},{name:"Build clickable prototype",status:"To do"}]);
  const [meetingStarted, setMeetingStarted] = useState(false);

  const notify = (s:string) => { setToast(s); window.setTimeout(()=>setToast(""),2600); };
  const go = (id:string) => { setActive(id); setShowCreate(false); };
  const filteredPeople = useMemo(()=>people.filter(p => (filter==="All" || p.skills.some(s=>s.toLowerCase().includes(filter.toLowerCase())) || p.role.toLowerCase().includes(filter.toLowerCase())) && (p.name+" "+p.role+" "+p.skills.join(" ")).toLowerCase().includes(search.toLowerCase())),[filter,search]);

  function publishPull() {
    if (!intent.trim()) { notify("Add a little detail about what you need first."); return; }
    const title = intent.trim().length > 54 ? intent.trim().slice(0,54)+"…" : intent.trim();
    setPulls([{title,category:"Project",timing:"Just posted",people:2,skills:["Collaboration","Open to skills"],score:96,owner:"You"},...pulls]);
    setIntent(""); setShowCreate(false); setActive("matches"); notify("Your PULL is live. Finding your people…");
  }
  function sendMessage() { if (!message.trim()) return; setMessages([...messages,message.trim()]); setMessage(""); }
  function addTask() { if (!task.trim()) return; setTasks([...tasks,{name:task.trim(),status:"To do"}]); setTask(""); notify("Task added to your workspace."); }

  return <main className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={()=>go("home")}><span className="brand-mark">p.</span><span>PULL<small>Find People, Not Profiles.</small></span></button>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(item=>{const Icon=item.icon; return <button key={item.id} className={\`nav-item \${active===item.id?"active":""} \${item.id==="create"?"create-nav":""}\`} onClick={()=>item.id==="create"?setShowCreate(true):go(item.id)}><Icon size={18}/><span>{item.label}</span>{item.id==="messages"&&<i className="nav-count">2</i>}</button>;})}</nav>
      <div className="sidebar-bottom">
        <div className="campus-mini"><div className="campus-icon"><Activity size={17}/></div><div><b>Your campus is active</b><span>24 people building teams</span></div><span className="live-dot"/></div>
        <button className="nav-item" onClick={()=>notify("Settings are coming soon in this demo.")}><Settings2 size={18}/>Settings</button>
        <div className="user-mini"><Avatar person={{initials:"YM",color:"lilac"}}/><div><b>Yashvi Manaktala</b><span>Graphic Era University</span></div><ChevronDown size={16}/></div>
      </div>
    </aside>

    <section className="main-panel">
      <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{nav.find(n=>n.id===active)?.label || (active==="matches"?"Your matches":"Team workspace")}</b></div><div className="top-actions"><span className="verified"><ShieldCheck size={14}/> Student verified</span><button className="icon-button" onClick={()=>go("notifications")} aria-label="Notifications"><Bell size={18}/><i/></button><Avatar person={{initials:"YM",color:"lilac"}} size="sm"/></div></header>
      <div className="content">
        {active==="home" && <>
          <div className="welcome-row"><div><div className="eyebrow">MONDAY, DECEMBER 21 <span className="eyebrow-dot"/> YOUR CAMPUS, YOUR PEOPLE</div><h1>Good evening, Yashvi <span className="wave">✳</span></h1><p className="muted">Big things happen when the right people find each other.</p></div><button className="outline-button" onClick={()=>go("discover")}><Compass size={16}/> Explore campus</button></div>
          <section className="intent-card"><div className="intent-copy"><Tag tone="violet"><Sparkles size={12}/> YOUR NEXT MOVE STARTS HERE</Tag><h2>What are you trying to<br/><em>make happen?</em></h2><p>Tell PULL what you need. We’ll help you find the people to make it real.</p></div><div className="intent-entry"><textarea value={intent} onChange={e=>setIntent(e.target.value)} placeholder="I want to find a designer for my hackathon…"/><div className="intent-bottom"><span><Sparkles size={14}/> Describe it in your own words</span><button className="primary-button" onClick={()=>setShowCreate(true)}>Find my people <ArrowRight size={16}/></button></div></div><div className="intent-suggestions">{["Hackathon team","Startup co-founder","DSA study partner","Creative project"].map(x=><button key={x} onClick={()=>setIntent("I’m looking for a "+x.toLowerCase()+".")}>＋ {x}</button>)}</div></section>
          <div className="home-grid"><div className="primary-column">
            <SectionTitle title="People You Should Meet" action="See all people"/>
            <div className="people-stack">{people.slice(0,3).map(p=><PersonCard key={p.name} person={p} onWhy={()=>setShowWhy(p.name)} onMeet={()=>setShowMeet(true)} onPull={()=>{setInterested([...interested,p.name]);notify("You pulled "+p.name+" in. Invitation sent.");}} interested={interested.includes(p.name)}/>)}</div>
            <SectionTitle title="PULLs for you" action="Explore all"/>
            <div className="pull-list">{pulls.slice(0,2).map((p,i)=><PullCard key={p.title+i} pull={p} onInterest={()=>{notify("Interest sent to "+p.owner+".");}}/>)}</div>
          </div><div className="side-column">
            <div className="radar-card"><div className="radar-head"><div><span className="eyebrow">CAMPUS RADAR</span><h3>Your campus, right now.</h3></div><span className="radar-live"><i/> LIVE</span></div><div className="radar-stats"><div><b>24</b><span>forming teams</span></div><div><b>08</b><span>startups recruiting</span></div><div><b>11</b><span>need designers</span></div></div><button onClick={()=>go("discover")}>Explore campus activity <ArrowUpRightIcon/></button></div>
            <div className="side-card"><SectionTitle title="Your week" action="Calendar"/><div className="event-row"><div className="date-tile"><b>23</b><span>DEC</span></div><div><b>Quick Meet with Riya</b><span>Wednesday · 7:30 PM</span></div><Video size={17}/></div><div className="event-row"><div className="date-tile soft"><b>26</b><span>DEC</span></div><div><b>Hackathon team sync</b><span>Saturday · 11:00 AM</span></div><Users size={17}/></div></div>
            <div className="tip-card"><div className="tip-icon"><Zap size={17}/></div><div><b>Make your skills discoverable</b><p>Add the skills you can help with to get better PULLs.</p><button onClick={()=>go("profile")}>Update profile <ArrowRight size={13}/></button></div></div>
          </div></div>
        </>}

        {(active==="discover" || active==="matches") && <><div className="page-heading"><div className="eyebrow">THE RIGHT PEOPLE ARE OUT THERE</div><h1>{active==="matches"?"People You Should Meet":"Discover your next collaboration."}</h1><p className="muted">Less scrolling through profiles. More finding people who are ready to build.</p></div><div className="search-bar"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search skills, people or what you want to make happen…"/><button className="filter-button"><Filter size={16}/> Filters</button></div><div className="filter-row">{["All","React","UI/UX","Python","Marketing"].map(f=><button key={f} onClick={()=>setFilter(f)} className={filter===f?"selected":""}>{f}</button>)}</div><SectionTitle title="People You Should Meet" action={\`\${filteredPeople.length} people found\`}/><div className="discover-grid">{filteredPeople.map(p=><PersonCard key={p.name} person={p} onWhy={()=>setShowWhy(p.name)} onMeet={()=>setShowMeet(true)} onPull={()=>{setInterested([...interested,p.name]);notify("Invitation sent to "+p.name+".");}} interested={interested.includes(p.name)}/>)}</div><SectionTitle title="Open PULLs" action="View board"/><div className="pull-list">{pulls.map((p,i)=><PullCard key={p.title+i} pull={p} onInterest={()=>notify("You’re interested. The creator has been notified.")}/>)}</div></>}

        {active==="create" && <CreateView intent={intent} setIntent={setIntent} publish={publishPull}/>}
        {active==="teams" && <><div className="page-heading"><div className="eyebrow">BUILD SOMETHING TOGETHER</div><h1>Your teams.</h1><p className="muted">A good match is just the beginning. This is where the work happens.</p></div><div className="team-hero"><div><Tag tone="green">● ACTIVE TEAM</Tag><h2>CodeRush</h2><p>Weekend Hackathon · 4 members</p><div className="team-avatars">{people.slice(0,4).map(p=><Avatar key={p.name} person={p} size="sm"/>)}</div></div><div className="progress-box"><span>Prototype submission</span><b>65%</b><div className="progress"><i/></div><small>2 days left · Next milestone</small></div></div><div className="team-tabs"><b>Overview</b><span>Tasks</span><span>Members</span><span>Meet</span><span>Files</span></div><SectionTitle title="Team tasks" action="Simple workspace"/><div className="kanban">{["To do","Doing","Done"].map(status=><div className="kanban-col" key={status}><div className="kanban-head">{status}<Tag>{tasks.filter(t=>t.status===status).length}</Tag></div>{tasks.filter(t=>t.status===status).map(t=><div className="task-card" key={t.name}><span>{t.name}</span><button onClick={()=>setTasks(tasks.map(x=>x.name===t.name?{...x,status:status==="To do"?"Doing":status==="Doing"?"Done":"To do"}:x))}>{status==="Done"?"↶":"→"}</button></div>)}</div>)}</div><div className="add-task"><input value={task} onChange={e=>setTask(e.target.value)} placeholder="Add a task to the team…"/><button className="primary-button" onClick={addTask}><Plus size={15}/> Add task</button></div><button className="outline-button" onClick={()=>notify("Collaboration marked complete. Endorsements are ready!")}>Mark collaboration complete <CheckCheck size={16}/></button></>}

        {active==="messages" && <><div className="page-heading"><div className="eyebrow">KEEP THE MOMENTUM GOING</div><h1>Messages</h1><p className="muted">Good collaborations start with a conversation.</p></div><div className="chat-layout"><div className="conversation-list"><div className="chat-search"><Search size={15}/><input placeholder="Find a conversation"/></div>{people.slice(0,3).map((p,i)=><button key={p.name} className={i===0?"conversation active":"conversation"}><Avatar person={p} size="sm"/><span><b>{p.name}</b><small>{i===0?"Want to do a quick meet?":"Sounds good, let's build."}</small></span><i>{i===0?"2m":"1d"}</i></button>)}</div><div className="chat-window"><div className="chat-person"><Avatar person={people[0]}/><div><b>Riya Sharma <ShieldCheck size={13}/></b><span><i/> Available · UI/UX Designer</span></div><button className="outline-button" onClick={()=>setShowMeet(true)}><Video size={15}/> Quick Meet</button></div><div className="chat-messages"><div className="chat-day">TODAY</div>{messages.map((m,i)=><div className={i%2===0?"bubble incoming":"bubble outgoing"} key={i}>{m}<small>{i%2===0?"7:18 PM":"7:20 PM"}</small></div>)}</div><div className="chat-compose"><button aria-label="Attach" onClick={()=>notify("File sharing will be available with connected storage.")}>＋</button><input value={message} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>e.key==="Enter"&&sendMessage()} placeholder="Write a message…"/><button className="send-button" onClick={sendMessage}><Send size={16}/></button></div></div></div></>}

        {active==="notifications" && <><div className="page-heading"><div className="eyebrow">WHAT’S MOVING</div><h1>Notifications</h1><p className="muted">Useful updates that help you take the next step.</p></div><div className="notification-list">{[{icon:Users,title:"4 people match your hackathon PULL.",sub:"Your new matches are ready to meet.",time:"12 min ago"},{icon:MessageCircle,title:"Riya is interested in your PULL.",sub:"UI/UX Designer · Available this weekend",time:"1 hour ago"},{icon:CalendarDays,title:"Your Quick Meet starts tomorrow.",sub:"Riya Sharma · 7:30 PM",time:"3 hours ago"},{icon:Zap,title:"Your team still needs one developer.",sub:"CodeRush · Hackathon this weekend",time:"Yesterday"}].map((n,i)=>{const I=n.icon;return <button className="notification" key={n.title} onClick={()=>i===0?go("matches"):i===1?go("messages"):i===2?setShowMeet(true):go("teams")}><div className="notification-icon"><I size={18}/></div><div><b>{n.title}</b><span>{n.sub}</span></div><small>{n.time}</small><ArrowRight size={16}/></button>})}</div></>}

        {active==="profile" && <><div className="profile-cover"/><div className="profile-main"><Avatar person={{initials:"YM",color:"lilac"}} size="lg"/><div className="profile-title"><div><h1>Yashvi Manaktala <ShieldCheck size={19}/></h1><p>Student · Graphic Era University</p></div><button className="outline-button" onClick={()=>notify("Profile editing is ready for the next iteration.")}>Edit profile</button></div><p className="profile-bio">Product-minded builder exploring technology, startups and meaningful collaborations. Always up for learning and making something useful.</p><SectionTitle title="Can help with"/><div className="skill-cloud">{["Python","Product thinking","Research","Content creation","Communication","Problem solving"].map(s=><Tag key={s}>{s}</Tag>)}</div><SectionTitle title="Collaboration reputation"/><div className="reputation-grid"><div><b>08</b><span>Collaborations</span></div><div><b>03</b><span>Projects built</span></div><div><b>12</b><span>Endorsements</span></div></div><SectionTitle title="Built with PULL"/><div className="project-card"><Tag tone="violet">PROJECT</Tag><h3>Campus Connect</h3><p>Student discovery concept · Product & Research</p><span>Research · Product strategy · Prototyping</span></div></>}</>}

      </div>
    </section>

    {showCreate && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowCreate(false)}><div className="modal create-modal"><button className="modal-close" onClick={()=>setShowCreate(false)}><X size={18}/></button><Tag tone="violet"><Sparkles size={12}/> CREATE A PULL</Tag><h2>What do you need?</h2><p>Describe what you’re trying to make happen. PULL will help turn it into a clear ask.</p><textarea autoFocus value={intent} onChange={e=>setIntent(e.target.value)} placeholder="Need two developers and one designer for a hackathon this weekend…"/><div className="extract-preview"><b><Sparkles size={15}/> We’ll look for</b><div><Tag>Relevant skills</Tag><Tag>Availability</Tag><Tag>Shared interests</Tag><Tag>Commitment fit</Tag></div></div><label className="check-line"><input type="checkbox"/> Make this a PULL Now <span>Urgent · visible for 24 hours</span></label><label className="check-line"><input type="checkbox"/> Private PULL <span>Recommend only to relevant people</span></label><button className="primary-button full" onClick={publishPull}>Understand my PULL <ArrowRight size={16}/></button></div></div>}
    {showWhy && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setShowWhy(null)}><div className="modal"><button className="modal-close" onClick={()=>setShowWhy(null)}><X size={18}/></button><Tag tone="violet"><Sparkles size={12}/> MATCH EXPLANATION</Tag><h2>Why {showWhy.split(" ")[0]}?</h2><p className="muted">This match is based on more than a shared keyword.</p><ul className="reason-list">{(people.find(p=>p.name===showWhy)?.reason||[]).map(r=><li key={r}><Check size={16}/>{r}</li>)}</ul><button className="primary-button full" onClick={()=>{setShowWhy(null);setShowMeet(true)}}>Set up a Quick Meet <Video size={16}/></button></div></div>}
    {showMeet && <div className="modal-backdrop"><div className="modal meet-modal"><button className="modal-close" onClick={()=>{setShowMeet(false);setMeetingStarted(false)}}><X size={18}/></button><div className="meet-symbol"><Video size={24}/></div><Tag tone="green">10 MIN QUICK MEET</Tag><h2>{meetingStarted?"You’re in the room.":"You & Riya could build something great."}</h2><p>{meetingStarted?"Demo meeting is active. Your camera and microphone controls are simulated.":"Don’t spend three days texting. Meet, align and decide what’s next."}</p><div className="meet-people"><div><Avatar person={people[0]} size="lg"/><b>Riya Sharma</b><span>UI/UX Designer</span></div><div><Avatar person={{initials:"YM",color:"lilac"}} size="lg"/><b>You</b><span>Product builder</span></div></div><div className="meet-actions"><button className="outline-button" onClick={()=>notify("Microphone muted (demo).")}>Mic</button><button className="outline-button" onClick={()=>notify("Camera turned off (demo).")}>Camera</button></div><button className="primary-button full" onClick={()=>meetingStarted?(setShowMeet(false),setMeetingStarted(false),notify("Quick Meet completed. Want to work together?")):setMeetingStarted(true)}>{meetingStarted?"End Quick Meet":"Start now"} <ArrowRight size={16}/></button></div></div>}
    {toast && <div className="toast"><CheckCircleIcon/> {toast}</div>}
    <nav className="mobile-nav">{[{id:"home",label:"Home",icon:Home},{id:"discover",label:"Discover",icon:Compass},{id:"create",label:"PULL",icon:Plus},{id:"teams",label:"Teams",icon:Users},{id:"profile",label:"You",icon:Layers3}].map(n=>{const I=n.icon;return <button key={n.id} className={active===n.id?"active":""} onClick={()=>n.id==="create"?setShowCreate(true):go(n.id)}><I size={n.id==="create"?22:19}/><span>{n.label}</span></button>})}</nav>
  </main>;
}

function PersonCard({person,onWhy,onMeet,onPull,interested}:{person:Person;onWhy:()=>void;onMeet:()=>void;onPull:()=>void;interested:boolean}) {
  return <article className="person-card"><div className="person-top"><Avatar person={person}/><div className="person-info"><b>{person.name} <ShieldCheck size={14}/></b><span>{person.role}</span><small>{person.school}</small></div><div className="match-score"><b>{person.score}%</b><span>MATCH</span></div></div><div className="person-skills">{person.skills.map(s=><Tag key={s}>{s}</Tag>)}</div><div className="person-meta"><span><i className="availability-dot"/>{person.availability}</span><span><CheckCheck size={14}/> Trusted collaborator</span></div><div className="person-actions"><button className="why-button" onClick={onWhy}><Sparkles size={14}/> Why this match?</button><button className="outline-button compact" onClick={onMeet}><Video size={14}/> Quick Meet</button><button className="primary-button compact" onClick={onPull}>{interested?"Invited ✓":"Pull them in"}</button></div></article>;
}
function PullCard({pull,onInterest}:{pull:Pull;onInterest:()=>void}) {
  return <article className="pull-card"><div className="pull-icon"><Hash size={18}/></div><div className="pull-details"><div className="pull-tags"><Tag>{pull.category}</Tag>{pull.urgent&&<Tag tone="urgent">PULL NOW</Tag>}<span>{pull.timing}</span></div><h3>{pull.title}</h3><div className="pull-skills">{pull.skills.map(s=><span key={s}>{s}</span>)}</div><small>By {pull.owner} · {pull.people} people needed</small></div><div className="pull-match"><b>{pull.score}%</b><span>RELEVANT</span><button onClick={onInterest}>I’m interested <ArrowRight size={13}/></button></div></article>;
}
function CreateView({intent,setIntent,publish}:{intent:string;setIntent:(v:string)=>void;publish:()=>void}) {
  return <div className="create-page"><div className="eyebrow">TURN AN IDEA INTO A TEAM</div><h1>Let’s make it happen.</h1><p className="muted">Start with what you need. We’ll help you find the right people.</p><div className="create-flow"><div className="flow-step active"><span>01</span><b>Your intent</b><small>What are you trying to do?</small></div><div className="flow-line"/><div className="flow-step"><span>02</span><b>Requirements</b><small>Skills, timing and fit</small></div><div className="flow-line"/><div className="flow-step"><span>03</span><b>Your people</b><small>Meet your matches</small></div></div><div className="create-form"><Tag tone="violet"><Sparkles size={12}/> START WITH A SENTENCE</Tag><h2>What do you need?</h2><p>Be as specific as you like. You can refine the details next.</p><textarea value={intent} onChange={e=>setIntent(e.target.value)} placeholder="Need two developers and one designer for a hackathon this weekend…"/><div className="example-prompts"><span>TRY:</span>{["Need a React developer","Find a DSA study partner","Build my hackathon team"].map(x=><button key={x} onClick={()=>setIntent(x)}>{x}</button>)}</div><div className="form-footer"><span><ShieldCheck size={15}/> You control who can discover your PULL.</span><button className="primary-button" onClick={publish}>Understand my PULL <ArrowRight size={16}/></button></div></div></div>;
}
function ArrowUpRightIcon(){return <ArrowDownRight size={15}/>;}
function CheckCircleIcon(){return <CheckCheck size={17}/>;}
