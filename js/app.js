import { Store } from "./store.js";

const $ = (id) => document.getElementById(id);
const today = localDate(new Date());
let store = new Store();
let supabaseClient = null;
let chart = null;
let currentUser = null;

const routines = {
  1:{name:"Chest + Triceps",exercises:["Machine / Barbell Chest Press","Incline Dumbbell Press","Chest Dips","Pec Deck / Cable Fly","Tricep Pushdown","Overhead Dumbbell Extension"]},
  2:{name:"Back + Biceps",exercises:["Lat Pulldown","Barbell Bent Over Row","Seated Cable Row","Face Pull","Barbell Curl","Hammer Curl"]},
  3:{name:"Legs",exercises:["Barbell Back Squat","Leg Press","Lying Leg Curl","Leg Extension","Walking Lunges","Standing Calf Raise"]},
  4:{name:"Chest + Shoulders",exercises:["Incline Chest Press","Flat Dumbbell Press","Barbell Shoulder Press","Lateral Raise","Rear Delt Fly","Tricep Pushdown"]},
  5:{name:"Back + Biceps (Variation)",exercises:["Underhand Lat Pulldown","One Arm Dumbbell Row","Seated Cable Row","Straight Arm Pulldown","Preacher Curl","Hammer Curl"]},
  6:{name:"Abs + Core",exercises:["Hanging Leg Raise","Cable Crunch","Russian Twist","Plank","Ab Wheel Rollout","Superman Hold"]},
  0:{name:"Rest Day",exercises:[]}
};
const routineOptions=["Chest + Triceps","Back + Biceps","Legs","Chest + Shoulders","Back + Biceps (Variation)","Abs + Core","Rest Day","Other"];
function localDate(d){const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0");return `${y}-${m}-${day}`;}
function weekdayFor(date){return new Date(`${date}T12:00:00`).getDay();}
function routineFor(date){return routines[weekdayFor(date)]||routines[0];}

function dateLabel(d){return new Date(`${d}T12:00:00`).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function show(id){$(id).classList.remove("hidden");}
function hide(id){$(id).classList.add("hidden");}
function message(id,text){$(id).textContent=text;}
function getConfig(){return {url:localStorage.getItem("forge_supabase_url")||"",key:localStorage.getItem("forge_supabase_key")||""};}

function connectSupabase(){
  const {url,key}=getConfig();
  if(url && key && window.supabase?.createClient){
    supabaseClient=window.supabase.createClient(url,key);
    supabaseClient.auth.onAuthStateChange(async (_event,session)=>{currentUser=session?.user||null; if(currentUser){await store.setRemote(supabaseClient,currentUser.id); showApp();}else{store.setRemote(null,null);showAuth();}});
    return true;
  }
  supabaseClient=null; return false;
}
async function showAuth(){show("authView");hide("appView");}
async function showApp(){hide("authView");show("appView");renderAll();}
async function init(){
  $("workoutDate").value=today;$("nutritionDate").value=today;$("metricDate").value=today;
  $("todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric"}).toUpperCase();
  const cfg=getConfig();$("supabaseUrl").value=cfg.url;$("supabaseKey").value=cfg.key;
  $("themeToggle").addEventListener("click",toggleTheme);
  document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>activateTab(b.dataset.tab)));
  document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>activateTab(b.dataset.go)));
  $("addExercise").addEventListener("click",()=>{addExercise();updateWorkoutProgress();});
  $("clearWorkout").addEventListener("click",loadSelectedRoutine);
  $("workoutDate").addEventListener("change",()=>{setRoutineForDate();loadSelectedRoutine();});
  $("splitName").addEventListener("change",loadSelectedRoutine);
  $("saveWorkout").addEventListener("click",saveWorkout);
  $("saveNutrition").addEventListener("click",saveNutrition);
  $("saveMetrics").addEventListener("click",saveMetrics);
  $("saveGoals").addEventListener("click",saveGoals);
  $("saveConnection").addEventListener("click",saveConnection);
  $("signIn").addEventListener("click",()=>auth("signInWithPassword"));
  $("signUp").addEventListener("click",()=>auth("signUp"));
  $("signOut").addEventListener("click",signOut);
  $("accountButton").addEventListener("click",()=>activateTab("settings"));
  $("exportWorkouts").addEventListener("click",()=>exportRows("workouts"));
  $("exportNutrition").addEventListener("click",()=>exportRows("nutrition"));
  $("exportMetrics").addEventListener("click",()=>exportRows("metrics"));
  $("exportAll").addEventListener("click",exportAll);
  $("splitName").innerHTML=routineOptions.map(name=>`<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join("");
  setRoutineForDate();loadSelectedRoutine();
  const configured=connectSupabase();
  if(configured){
    const {data:{session}}=await supabaseClient.auth.getSession();
    if(session){currentUser=session.user;await store.setRemote(supabaseClient,currentUser.id);await showApp();}else showAuth();
  }else{
    // Local-first mode allows a preview without creating an account. Data stays in this browser until cloud is configured.
    currentUser=null;await showApp();message("syncStatus","Local-first mode: records are saved on this device. Connect Supabase for cloud sync.");
  }
}
function toggleTheme(){
  const next=document.documentElement.dataset.theme==="light"?"dark":"light";
  document.documentElement.dataset.theme=next;localStorage.setItem("forge_theme",next);
  $("themeToggle").textContent=next==="light"?"☼":"◐";if(chart)renderChart();
}
function activateTab(name){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
  document.querySelectorAll(".tab-panel").forEach(p=>p.classList.toggle("hidden",p.id!==`${name}Panel`));
}
function addExercise(name="",sets=[{weight:"",reps:"10",difficulty:""},{weight:"",reps:"10",difficulty:""},{weight:"",reps:"10",difficulty:""}]){
  const wrap=document.createElement("article");wrap.className="exercise-card";
  wrap.innerHTML=`<div class="exercise-head"><div class="exercise-title-wrap"><span class="exercise-number"></span><input class="exercise-name" aria-label="Exercise name" placeholder="Exercise name" value="${escapeHtml(name)}"></div><button class="remove-btn" aria-label="Remove exercise">×</button></div><div class="set-labels"><span>SET</span><span>WEIGHT (KG)</span><span>REPS / SEC</span><span>EFFORT</span><span></span></div><div class="set-container"></div><button class="text-btn add-set">＋ Add set</button>`;
  const container=wrap.querySelector(".set-container");
  const addSet=(w="",r="",difficulty="")=>{const n=container.children.length+1;const row=document.createElement("div");row.className="set-grid";row.innerHTML=`<span>${n}</span><input class="set-weight" type="number" min="0" step="0.5" placeholder="kg" value="${escapeHtml(w)}" aria-label="Weight in kg"><input class="set-reps" type="number" min="0" step="1" placeholder="reps" value="${escapeHtml(r)}" aria-label="Reps"><select class="set-difficulty" aria-label="Set difficulty"><option value="">Select</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select><button class="remove-btn" aria-label="Remove set">×</button>`;row.querySelector(".set-difficulty").value=difficulty||"";row.querySelector("button").onclick=()=>{row.remove();renumberSets(container);updateWorkoutProgress();};row.querySelectorAll("input,select").forEach(el=>el.addEventListener("input",updateWorkoutProgress));container.append(row);updateWorkoutProgress();};
  sets.forEach(s=>addSet(s.weight??"",s.reps??"10",s.difficulty??""));
  wrap.querySelector(".add-set").onclick=()=>addSet();
  wrap.querySelector(".remove-btn").onclick=()=>{wrap.remove();renumberExercises();updateWorkoutProgress();};
  wrap.querySelector(".exercise-name").addEventListener("input",updateWorkoutProgress);
  $("exerciseRows").append(wrap);renumberExercises();updateWorkoutProgress();
}
function renumberSets(container){[...container.children].forEach((el,i)=>el.firstElementChild.textContent=i+1);}
function renumberExercises(){document.querySelectorAll(".exercise-card").forEach((card,i)=>card.querySelector(".exercise-number").textContent=`${String(i+1).padStart(2,"0")}`);}
function setRoutineForDate(){const date=$("workoutDate").value||today;const routine=routineFor(date);$("splitName").value=routine.name;$("workoutHeading").textContent=date===today?"Today's workout":`${dateLabel(date)} workout`;}
function loadSelectedRoutine(){const name=$("splitName").value;const routine=Object.values(routines).find(r=>r.name===name);const names=name==="Other"?[]:(routine?.exercises||[]);$("exerciseRows").innerHTML="";names.forEach(n=>addExercise(n));if(!names.length&&name!=="Rest Day")addExercise();$("routineTag").textContent=name==="Rest Day"?"Recovery day":`${names.length||1} exercises`;message("workoutMessage",name==="Rest Day"?"Rest and recover. You can still add an optional activity.":"Routine loaded. Enter your weight, reps and effort for each set.");updateWorkoutProgress();}
function defaultSetsFor(name){const reps=/Plank|Superman Hold/i.test(name)?"30":"10";return Array.from({length:3},()=>({weight:"",reps,difficulty:""}));}
function updateWorkoutProgress(){const cards=[...document.querySelectorAll(".exercise-card")];const done=cards.filter(c=>[...c.querySelectorAll(".set-grid")].some(r=>Number(r.querySelector(".set-reps").value)>0&&r.querySelector(".set-difficulty").value)).length;const totalSets=cards.reduce((n,c)=>n+c.querySelectorAll(".set-grid").length,0);const logged=[...document.querySelectorAll(".set-grid")].filter(r=>Number(r.querySelector(".set-reps").value)>0||Number(r.querySelector(".set-weight").value)>0).length;$("exerciseCount").textContent=`${done} / ${cards.length} exercises`;$("setCount").textContent=`${logged} of ${totalSets} sets filled`;$("workoutProgress").style.width=`${cards.length?done/cards.length*100:0}%`;}
function collectExercises(){return [...document.querySelectorAll(".exercise-card")].map(card=>({name:card.querySelector(".exercise-name").value.trim(),sets:[...card.querySelectorAll(".set-grid")].map(row=>({weight:Number(row.querySelector(".set-weight").value)||0,reps:Number(row.querySelector(".set-reps").value)||0,difficulty:row.querySelector(".set-difficulty").value||null})).filter(s=>s.weight>0||s.reps>0||s.difficulty)})).filter(e=>e.name&&e.sets.length);}
async function saveWorkout(){
  const record={id:crypto.randomUUID(),date:$("workoutDate").value||today,split:$("splitName").value,notes:$("workoutNotes").value.trim(),exercises:collectExercises(),created_at:new Date().toISOString()};
  if(!record.exercises.length){message("workoutMessage","Add an exercise with at least one set and reps/weight.");return;}
  await store.add("workouts",record);message("workoutMessage","Workout saved on this device. If cloud sync is connected, check the sync status for upload confirmation.");$("workoutNotes").value="";renderAll();
}
async function saveNutrition(){
  const record={id:crypto.randomUUID(),date:$("nutritionDate").value||today,calories:num("calories"),protein_g:num("protein"),carbs_g:num("carbs"),fats_g:num("fats"),notes:$("nutritionNotes").value.trim()};
  if(!record.calories&&!record.protein_g&&!record.carbs_g&&!record.fats_g){message("nutritionHistory","Enter at least one nutrition value.");return;}
  await store.add("nutrition",record);$("nutritionNotes").value="";message("nutritionHistory","Nutrition saved.");renderAll();
}
async function saveMetrics(){
  const record={id:crypto.randomUUID(),date:$("metricDate").value||today,weight_kg:num("metricWeight"),chest_cm:num("chest"),waist_cm:num("waist"),arms_cm:num("arms"),thighs_cm:num("thighs"),notes:$("metricNotes").value.trim()};
  if(!Object.entries(record).some(([k,v])=>k.endsWith("_kg")||k.endsWith("_cm")?v>0:false)){message("metricsHistory","Enter at least one measurement.");return;}
  await store.add("metrics",record);$("metricNotes").value="";message("metricsHistory","Measurements saved.");renderAll();
}
function num(id){return Number($(id).value)||0;}
async function saveGoals(){
  await store.setGoals({targetWeight:num("targetWeight")||70,proteinTarget:num("proteinTarget")||115});
  message("syncStatus","Goals saved.");renderAll();
}
async function saveConnection(){
  const url=$("supabaseUrl").value.trim().replace(/\/$/,""),key=$("supabaseKey").value.trim();
  if(!url.startsWith("https://")||!key){message("connectionStatus","Enter a valid HTTPS project URL and public anon/publishable key.");return;}
  localStorage.setItem("forge_supabase_url",url);localStorage.setItem("forge_supabase_key",key);
  if(!connectSupabase()){message("connectionStatus","Supabase library unavailable. Check your connection and reload.");return;}
  message("connectionStatus","Connection settings saved. Sign in or create an account to sync.");
  showAuth();
}
async function auth(method){
  if(!supabaseClient){message("authMessage","Save your Supabase URL and public key in Settings first.");return;}
  const email=$("email").value.trim(),password=$("password").value;
  if(!email||password.length<6){message("authMessage","Enter an email and a password of at least 6 characters.");return;}
  const result=await supabaseClient.auth[method]({email,password});
  if(result.error){message("authMessage",result.error.message);return;}
  if(method==="signUp"&&!result.data.session)message("authMessage","Account created. Check your email to confirm, then sign in.");
}
async function signOut(){if(supabaseClient)await supabaseClient.auth.signOut();currentUser=null;store.setRemote(null,null);showAuth();}
function renderAll(){
  const workouts=store.all("workouts").sort((a,b)=>b.date.localeCompare(a.date));
  const nutrition=store.all("nutrition").sort((a,b)=>b.date.localeCompare(a.date));
  const metrics=store.all("metrics").sort((a,b)=>b.date.localeCompare(a.date));
  const month=today.slice(0,7);
  const latestWeight=metrics.find(m=>m.weight_kg>0)?.weight_kg;$("weightStat").textContent=latestWeight?`${latestWeight} kg`:"—";
  $("workoutStat").textContent=workouts.filter(w=>w.date.startsWith(month)).length;
  $("proteinStat").textContent=nutrition[0]?.protein_g?`${nutrition[0].protein_g} g`:"—";
  $("streakValue").textContent=calculateStreak(workouts);
  const dayNames=["SUN","MON","TUE","WED","THU","FRI","SAT"];
  $("splitGrid").innerHTML=dayNames.map((day,i)=>{const r=routines[i];return `<div class="split-card ${new Date().getDay()===i?"today":""}"><span class="day">${day}</span><strong>${r.name}</strong><small>${r.exercises.length?`${r.exercises.length} exercises`:"Recovery"}</small></div>`;}).join("");
  $("recentSessions").innerHTML=workouts.slice(0,4).map(w=>`<div class="record"><div><strong>${escapeHtml(w.split)}</strong><small>${dateLabel(w.date)} · ${w.exercises?.length||0} exercises</small></div><span class="record-value">${totalSets(w)} sets</span></div>`).join("")||'<p class="muted tiny">No workouts logged yet. Your first session will appear here.</p>';
  $("workoutHistory").innerHTML=workouts.map(w=>`<div class="record"><div><strong>${escapeHtml(w.split)}</strong><small>${dateLabel(w.date)} · ${w.exercises?.map(e=>escapeHtml(e.name)).join(", ")}</small></div><span class="record-value">${totalSets(w)} sets</span></div>`).join("")||'<p class="muted tiny">No workout records yet.</p>';
  $("nutritionHistory").innerHTML=nutrition.map(n=>`<div class="record"><div><strong>${dateLabel(n.date)}</strong><small>${n.calories||0} kcal · C ${n.carbs_g||0} g · F ${n.fats_g||0} g</small></div><span class="record-value">${n.protein_g||0} g protein</span></div>`).join("")||'<p class="muted tiny">No nutrition records yet.</p>';
  $("metricsHistory").innerHTML=metrics.map(m=>`<div class="record"><div><strong>${dateLabel(m.date)}</strong><small>Chest ${m.chest_cm||"—"} · Waist ${m.waist_cm||"—"} · Arms ${m.arms_cm||"—"} cm</small></div><span class="record-value">${m.weight_kg||"—"} kg</span></div>`).join("")||'<p class="muted tiny">No measurements yet.</p>';
  const goals=store.getGoals();$("targetWeight").value=goals.targetWeight;$("proteinTarget").value=goals.proteinTarget;
  renderChart(metrics);
}
function totalSets(w){return (w.exercises||[]).reduce((sum,e)=>sum+(e.sets||[]).length,0);}
function calculateStreak(workouts){
  const days=new Set(workouts.map(w=>w.date));let d=new Date();d.setHours(12,0,0,0);
  if(!days.has(d.toISOString().slice(0,10)))d.setDate(d.getDate()-1);
  let count=0;while(days.has(d.toISOString().slice(0,10))){count++;d.setDate(d.getDate()-1);}return count;
}
function renderChart(metrics=store.all("metrics")){
  const entries=metrics.filter(m=>m.weight_kg>0).sort((a,b)=>a.date.localeCompare(b.date));
  $("chartEmpty").classList.toggle("hidden",entries.length>0);
  const canvas=$("weightChart");if(!window.Chart)return;
  if(chart)chart.destroy();
  chart=new Chart(canvas,{type:"line",data:{labels:entries.map(m=>dateLabel(m.date)),datasets:[{label:"Weight",data:entries.map(m=>m.weight_kg),borderColor:getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(),backgroundColor:"transparent",tension:.3,pointRadius:4}]},options:{responsive:true,plugins:{legend:{display:false}},scales:{x:{ticks:{color:getComputedStyle(document.documentElement).getPropertyValue("--muted").trim()}},y:{ticks:{color:getComputedStyle(document.documentElement).getPropertyValue("--muted").trim()}}}}});
}
function download(name,rows){
  if(!rows.length){alert("No records to export yet.");return;}
  const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))];
  const csv=[cols.join(","),...rows.map(r=>cols.map(c=>`"${String(typeof r[c]==="object"?JSON.stringify(r[c]):r[c]??"").replace(/"/g,'""')}"`).join(","))].join("\n");
  const a=document.createElement("a"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);
}
function exportRows(type){download(`forge-${type}-${today}.csv`,store.all(type));}
function exportAll(){download(`forge-backup-${today}.json`,[{exported_at:new Date().toISOString(),workouts:store.all("workouts"),nutrition:store.all("nutrition"),metrics:store.all("metrics"),goals:store.getGoals()}]);}
const savedTheme=localStorage.getItem("forge_theme")||"dark";document.documentElement.dataset.theme=savedTheme;
init();
if("serviceWorker" in navigator && location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(()=>{}));
