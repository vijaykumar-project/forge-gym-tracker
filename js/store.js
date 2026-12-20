const KEYS={workouts:"forge_workouts",nutrition:"forge_nutrition",metrics:"forge_metrics",goals:"forge_goals"};

export class Store {
  constructor(){ this.client=null; this.userId=null; }

  all(type){
    try { return JSON.parse(localStorage.getItem(KEYS[type])||"[]"); }
    catch { return []; }
  }

  async setRemote(client,userId){
    this.client=client;
    this.userId=userId;
    if(client && userId) return await this.pull();
    return {workouts:0,nutrition:0,metrics:0};
  }

  async pull(){
    if(!this.client || !this.userId) throw new Error("Sign in before syncing.");
    const counts={};
    const configs=[
      ["workouts","workout_sessions","workout_date",(r)=>({id:r.id,date:r.workout_date,split:r.split_name,notes:r.notes,exercises:r.payload?.exercises||[],created_at:r.created_at})],
      ["nutrition","nutrition_logs","logged_on",(r)=>({id:r.id,date:r.logged_on,calories:r.calories,protein_g:r.protein_g,carbs_g:r.carbs_g,fats_g:r.fats_g,notes:r.notes,created_at:r.created_at})],
      ["metrics","body_metrics","recorded_on",(r)=>({id:r.id,date:r.recorded_on,weight_kg:r.weight_kg,chest_cm:r.chest_cm,waist_cm:r.waist_cm,arms_cm:r.arms_cm,thighs_cm:r.thighs_cm,notes:r.notes,created_at:r.created_at})]
    ];
    for(const [type,table,dateColumn,normalize] of configs){
      const {data,error}=await this.client.from(table).select("*").eq("user_id",this.userId).order(dateColumn,{ascending:false});
      if(error) throw new Error(`Could not download ${table}: ${error.message}`);
      const cloudRecords=(data||[]).map(normalize);
      // Preserve device-only entries; cloud records win when the same id exists.
      const byId=new Map(this.all(type).map(record=>[record.id,record]));
      for(const record of cloudRecords) byId.set(record.id,record);
      const records=[...byId.values()].sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      localStorage.setItem(KEYS[type],JSON.stringify(records));
      counts[type]=cloudRecords.length;
    }
    return counts;
  }

  async add(type,record){
    if(!KEYS[type]) throw new Error(`Unknown record type: ${type}`);
    const rows=this.all(type);
    localStorage.setItem(KEYS[type],JSON.stringify([record,...rows.filter(r=>r.id!==record.id)]));
    if(!this.client || !this.userId) return {synced:false,local:true};

    let table,payload;
    if(type==="workouts"){
      table="workout_sessions";
      payload={id:record.id,user_id:this.userId,workout_date:record.date,split_name:record.split,notes:record.notes,payload:{exercises:record.exercises},completed:true};
    } else if(type==="nutrition"){
      table="nutrition_logs";
      payload={id:record.id,user_id:this.userId,logged_on:record.date,calories:record.calories,protein_g:record.protein_g,carbs_g:record.carbs_g,fats_g:record.fats_g,notes:record.notes};
    } else {
      table="body_metrics";
      payload={id:record.id,user_id:this.userId,recorded_on:record.date,weight_kg:record.weight_kg||null,chest_cm:record.chest_cm||null,waist_cm:record.waist_cm||null,arms_cm:record.arms_cm||null,thighs_cm:record.thighs_cm||null,notes:record.notes};
    }
    const {error}=await this.client.from(table).upsert(payload);
    if(error) return {synced:false,local:true,error:error.message};
    return {synced:true,local:true};
  }

  getGoals(){
    try{return JSON.parse(localStorage.getItem(KEYS.goals)||'{"targetWeight":70,"proteinTarget":115}');}
    catch{return {targetWeight:70,proteinTarget:115};}
  }
  async setGoals(goals){localStorage.setItem(KEYS.goals,JSON.stringify(goals));}
}
