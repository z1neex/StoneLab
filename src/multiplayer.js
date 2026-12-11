import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm';

const SUPABASE_URL='https://nsjckhvnvicxmhawscbj.supabase.co';
const SUPABASE_KEY='sb_publishable_XB5ASoMDTsxb4dwl1YYJOQ_XW7DqyNj';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const playerId='player-'+Math.random().toString(36).slice(2,10);
let channel=null,connected=false,lastTrack=0,lastPosition={x:0,y:4,z:0,yaw:0};

export function startSharedWorld({onBlockChange,onPlayersChange,onStatus}={}){
  const report=typeof onStatus==='function'?onStatus:()=>{};
  channel=supabase.channel('stonelab-global-world',{config:{presence:{key:playerId}}});
  channel.on('postgres_changes',{event:'*',schema:'public',table:'world_edits'},payload=>{
    const row=payload.eventType==='DELETE'?{...payload.old,block_type:null}:payload.new;
    if(typeof onBlockChange==='function')onBlockChange(row);
  });
  channel.on('presence',{event:'sync'},()=>{
    const state=channel.presenceState();
    const players=[];
    for(const [key,entries] of Object.entries(state)){
      for(const p of entries||[]){if(p.playerId!==playerId)players.push(p);}
    }
    if(typeof onPlayersChange==='function')onPlayersChange(players);
  });
  channel.subscribe(async status=>{
    if(status==='SUBSCRIBED'){
      connected=true;report('connected');
      await channel.track({...lastPosition,playerId});
    }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
      connected=false;report('error');
    }
  });

  (async()=>{
    const {data,error}=await supabase.from('world_edits').select('x,y,z,block_type');
    if(error){console.error('StoneLab world load:',error.message);report('error');return;}
    for(const row of data||[]){if(typeof onBlockChange==='function')onBlockChange(row);}
  })();

  return {
    saveBlock(x,y,z,block_type){
      supabase.from('world_edits').upsert({x,y,z,block_type,updated_at:new Date().toISOString()},{onConflict:'x,y,z'})
        .then(({error})=>{if(error){console.error('StoneLab save:',error.message);report('error');}});
    },
    trackPosition(position){
      lastPosition={x:position.x,y:position.y,z:position.z,yaw:position.yaw};
      const now=Date.now();
      if(connected&&channel&&now-lastTrack>120){lastTrack=now;channel.track({...lastPosition,playerId});}
    }
  };
}
