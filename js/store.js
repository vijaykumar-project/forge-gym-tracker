const KEYS={workouts:"forge_workouts",nutrition:"forge_nutrition",metrics:"forge_metrics",goals:"forge_goals"};
export class Store{
  constructor(){this.client=null;this.userId=null;}
  all(type){try{return JSON.parse(localStorage.getItem(KEYS[type])||"[]");}catch{return [];}}
  async setRemote(client,userId){this.client=client;this.userId=userId;if(client&&userId)await this.pull();}
  async pull(){
    for(const [type,table] of [["workouts","workout_sessions"],["nutrition","nutrition_logs"],["metrics","body_metrics"]]){
      const {data,error}=await this.client.from(table).select("*").eq("user_id",this.userId).order(type==="workouts"?"workout_date":type==="nutrition"?"logged_on":"recorded_on",{ascending:false});
      if(error){console.warn("Cloud read",table,error.message);continue;}
      const normalized=(data||[]).map(r=>type==="workouts"?{id:r.id,date:r.workout_date,split:r.split_name,notes:r.notes,exercises:r.payload?.exercises||[],created_at:r.created_at}:type==="nutrition"?{id:r.id,date:r.logged_on,calories:r.calories,protein_g:r.protein_g,carbs_g:r.carbs_g,fats_g:r.fats_g,notes:r.notes}:{id:r.id,date:r.recorded_on,weight_kg:r.weight_kg,chest_cm:r.chest_cm,waist_cm:r.waist_cm,arms_cm:r.arms_cm,thighs_cm:r.thighs_cm,notes:r.notes});
      localStorage.setItem(KEYS[type],JSON.stringify(normalized));
    }
  }
  async add(type,record){
    const rows=this.all(type);rows.unshift(record);localStorage.setItem(KEYS[type],JSON.stringify(rows));
    if(!this.client||!this.userId)return;
    let table,payload;
    if(type==="workouts"){table="workout_sessions";payload={id:record.id,user_id:this.userId,workout_date:record.date,split_name:record.split,notes:record.notes,payload:{exercises:record.exercises},completed:true};}
    if(type==="nutrition"){table="nutrition_logs";payload={id:record.id,user_id:this.userId,logged_on:record.date,calories:record.calories,protein_g:record.protein_g,carbs_g:record.carbs_g,fats_g:record.fats_g,notes:record.notes};}
    if(type==="metrics"){table="body_metrics";payload={id:record.id,user_id:this.userId,recorded_on:record.date,weight_kg:record.weight_kg||null,chest_cm:record.chest_cm||null,waist_cm:record.waist_cm||null,arms_cm:record.arms_cm||null,thighs_cm:record.thighs_cm||null,notes:record.notes};}
    const {error}=await this.client.from(table).upsert(payload);if(error)console.error("Cloud save failed; local copy retained.",error.message);
  }
  getGoals(){try{return JSON.parse(localStorage.getItem(KEYS.goals)||'{"targetWeight":70,"proteinTarget":115}');}catch{return {targetWeight:70,proteinTarget:115};}}
  async setGoals(goals){localStorage.setItem(KEYS.goals,JSON.stringify(goals));}
}
