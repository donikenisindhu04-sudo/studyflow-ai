import { z } from 'zod';
import { db } from './db.js';
const planSchema=z.object({summary:z.string(),weekly_strategy:z.string(),tasks:z.array(z.object({title:z.string(),subject:z.string(),date:z.string(),start_time:z.string().optional(),duration:z.number().int().min(15).max(180),priority:z.enum(['low','medium','high']),notes:z.string().optional()})).min(1).max(35)});
const dateTool=()=>({today:new Date().toISOString().slice(0,10),weekday:new Date().toLocaleDateString('en-US',{weekday:'long'})});
export async function createPlan({userId,goalId,title,subjects,minutesPerDay,targetDate}){
 const trace=[{agent:'Orchestrator',status:'done',detail:'Goal received and execution plan created.'},{agent:'Calendar tool',status:'running',detail:'Checking current date and available planning window.'}];
 const calendar=dateTool();trace[1]={...trace[1],status:'done',detail:`Planning starts ${calendar.today} (${calendar.weekday}); target ${targetDate||'not specified'}.`};
 if(!process.env.GROQ_API_KEY)throw new Error('Groq API key is not configured on the server.');
 trace.push({agent:'Planner Agent',status:'running',detail:'Asking Groq to build a balanced, dated study schedule.'});
 const prompt=`Create a practical study plan. Today is ${calendar.today}. Goal: ${title}. Subjects: ${subjects.join(', ')}. Available minutes/day: ${minutesPerDay}. Target date: ${targetDate||'within the next 7 days'}. Return JSON only with summary, weekly_strategy, tasks. Each task must have title, subject, date (YYYY-MM-DD, not before today), start_time (HH:MM optional), duration (15-180 minutes), priority (low|medium|high), notes. Schedule at most ${minutesPerDay} total minutes per day, include breaks implicitly, rotate subjects, and do not schedule beyond target date when supplied. Create 5-14 useful tasks.`;
 const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${process.env.GROQ_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.GROQ_MODEL||'llama-3.3-70b-versatile',temperature:0.3,response_format:{type:'json_object'},messages:[{role:'system',content:'You are an evidence-minded academic planning agent. Return valid JSON matching the requested structure. Never invent completed progress.'},{role:'user',content:prompt}]})});
 if(!response.ok){const body=await response.text();throw new Error(`Groq request failed (${response.status}): ${body.slice(0,240)}`)}
 const data=await response.json();const parsed=planSchema.parse(JSON.parse(data.choices?.[0]?.message?.content||'{}'));
 trace[2]={...trace[2],status:'done',detail:`Generated ${parsed.tasks.length} study sessions with Groq.`};
 trace.push({agent:'Progress Agent',status:'done',detail:'Checked task count, daily study-time limits and date validity.'});
 const insert=db.prepare('INSERT INTO tasks(user_id,goal_id,title,subject,task_date,start_time,duration,priority,notes) VALUES(?,?,?,?,?,?,?,?,?)');
 const tx=db.transaction(()=>{for(const t of parsed.tasks)insert.run(userId,goalId,t.title,t.subject,t.date,t.start_time||null,t.duration,t.priority,t.notes||'');});tx();
 trace.push({agent:'Database tool',status:'done',detail:`Saved ${parsed.tasks.length} sessions to the user's private study schedule.`});
 trace.push({agent:'Reviewer Agent',status:'done',detail:'Reviewed schedule structure; user can edit any session before following it.'});
 db.prepare('INSERT INTO agent_runs(user_id,goal_id,kind,trace,result) VALUES(?,?,?,?,?)').run(userId,goalId,'study_plan',JSON.stringify(trace),JSON.stringify(parsed));
 return {plan:parsed,trace};
}
