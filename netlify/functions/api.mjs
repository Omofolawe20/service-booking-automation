import { getStore } from '@netlify/blobs';
const store=getStore('good-hours-demo',{consistency:'strong'});
const services=[
  {id:1,business:'esthetician',name:'Glow facial',category:'Skin care',duration_min:60,price:35000,description:'A calm facial tailored to the service selected.'},
  {id:2,business:'esthetician',name:'Brow shaping',category:'Brows',duration_min:30,price:18000,description:'A tidy, considered brow appointment.'},
  {id:3,business:'esthetician',name:'Consultation',category:'First visit',duration_min:30,price:0,description:'A short conversation before choosing a treatment.'},
  {id:4,business:'decorator',name:'Room refresh consultation',category:'Interior design',duration_min:60,price:45000,description:'A focused conversation about one room and its next chapter.'},
  {id:5,business:'decorator',name:'Home styling visit',category:'Interior design',duration_min:90,price:85000,description:'An in-person session to review layout, colour, and styling.'},
  {id:6,business:'decorator',name:'Project discovery call',category:'Planning',duration_min:30,price:0,description:'A first call to understand the project and agree next steps.'}
];
const seed=()=>({bookings:[],events:[],nextBookingId:1,nextEventId:1});
async function load(){return await store.get('state',{type:'json'})||seed();} async function save(s){await store.setJSON('state',s);}
const json=(b,status=200)=>Response.json(b,{status,headers:{'Cache-Control':'no-store'}}), clean=x=>String(x??'').trim();
const mins=v=>{const m=/^(\d{2}):(\d{2})$/.exec(v);return m?Number(m[1])*60+Number(m[2]):NaN;};
const future=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const x=new Date(`${d}T00:00:00Z`);return !Number.isNaN(+x)&&x.toISOString().slice(0,10)===d&&d>=new Date().toISOString().slice(0,10);};
const event=(s,id,kind,message)=>s.events.unshift({id:s.nextEventId++,booking_id:id,kind,message,created_at:new Date().toISOString()});
export default async request=>{
 try{
  const url=new URL(request.url),path=url.pathname,method=request.method;
  if(path==='/api/health')return json({status:'ok'});
  const s=await load();
  if(path==='/api/overview'&&method==='GET'){
   const business=['esthetician','decorator'].includes(url.searchParams.get('business'))?url.searchParams.get('business'):'esthetician';
   const bookings=s.bookings.filter(b=>b.business===business&&b.status==='confirmed'||b.business===business&&b.status==='cancelled').sort((a,b)=>(a.booking_date+a.start_time).localeCompare(b.booking_date+b.start_time)).slice(0,30).map(b=>({...b,...services.find(x=>x.id===b.service_id)}));
   const events=s.events.filter(e=>s.bookings.some(b=>b.id===e.booking_id&&b.business===business)).slice(0,15), own=s.bookings.filter(b=>b.business===business);
   return json({business,services:services.filter(x=>x.business===business),bookings,events,metrics:{upcoming:own.filter(b=>b.status==='confirmed').length,confirmed:own.filter(b=>b.status==='confirmed').length,cancelled:own.filter(b=>b.status==='cancelled').length,queued:events.filter(e=>e.kind==='reminder queued'&&own.some(b=>b.id===e.booking_id&&b.status==='confirmed')).length}});
  }
  if(path==='/api/bookings'&&method==='POST'){
   const b=await request.json(),business=clean(b.business),serviceId=Number(b.serviceId),name=clean(b.name),email=clean(b.email).toLowerCase(),date=clean(b.date),start=clean(b.time);
   if(!['esthetician','decorator'].includes(business)||name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!future(date)||!Number.isFinite(mins(start)))return json({error:'Check your name, email, future date, time, and business type.'},400);
   const service=services.find(x=>x.id===serviceId&&x.business===business);if(!service)return json({error:'Choose a service from this business.'},400);
   const starts=mins(start),ends=starts+service.duration_min;if(starts<540||ends>1020||starts%30!==0)return json({error:'Choose a start time between 9:00 AM and 4:00 PM on the half hour.'},400);
   const conflict=s.bookings.some(x=>x.business===business&&x.booking_date===date&&x.status==='confirmed'&&starts<mins(x.end_time)&&ends>mins(x.start_time));if(conflict)return json({error:'That time overlaps an existing appointment. Choose another slot.'},409);
   const id=s.nextBookingId++,end=`${String(Math.floor(ends/60)).padStart(2,'0')}:${String(ends%60).padStart(2,'0')}`;
   const prep=`Prepare for a ${service.duration_min}-minute ${service.name.toLowerCase()} appointment on ${date} at ${start}. Confirm the room or visit setup and allow a short transition before the next booking.`;
   s.bookings.unshift({id,business,service_id:serviceId,customer_name:'Demo customer',email:'',booking_date:date,start_time:start,end_time:end,status:'confirmed',prep_brief:prep,ai_mode:'rules demo',created_at:new Date().toISOString()});
   event(s,id,'booking confirmed',`Demo booking #${id} for ${service.name} confirmed. No customer contact details were saved.`);event(s,id,'reminder queued',`A sample reminder is queued for ${date} at ${start}. No message is sent.`);event(s,id,'staff prep ready','Rules-based preparation brief is ready for the business owner.');await save(s);
   return json({ok:true,id,service:service.name,prepBrief:prep,aiMode:'rules demo',message:`You’re booked for ${service.name} on ${date} at ${start}.`},201);
  }
  const cancel=path.match(/^\/api\/bookings\/(\d+)\/cancel$/);
  if(cancel&&method==='POST'){const b=s.bookings.find(x=>x.id===Number(cancel[1]));if(!b)return json({error:'Booking not found.'},404);if(b.status!=='cancelled'){b.status='cancelled';event(s,b.id,'booking cancelled',`Demo booking #${b.id} cancelled. Its time is available again.`);event(s,b.id,'reminder stopped',`Sample reminder for booking #${b.id} marked inactive.`);await save(s);}return json({ok:true});}
  return json({error:'Not found.'},404);
 }catch(error){console.error(error);return json({error:'Something went wrong. Please try again.'},500);}
};
export const config={path:['/api/health','/api/overview','/api/bookings','/api/bookings/:id/cancel']};
