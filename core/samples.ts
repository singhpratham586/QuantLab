import {normalize} from './normalize'
import {random,normal} from './random'
export const universe=['SPY','QQQ','AAPL','NVDA','MSFT','GLD']
export function generate(symbol:string,seed=142){
 const index=universe.indexOf(symbol)
 const u=random(seed),v=random(444+index*232)
 const rows:import('./data').Bar[]=[]
 let close=[478,410,182,55,364,187][index]
 const round=(v:number)=>Math.round(v*100)/100
 for(let t=Date.UTC(2024,0,1);t<Date.UTC(2026,0,1);t+=86400000){
 const day=new Date(t)
 if([0,6].includes(day.getUTCDay()))continue
 const market=normal(u)
 const shock=normal(v)
 const drift=0.00045+0.001*Math.sin(rows.length/29)
 const move=drift+[.009,.011,.009,.014,.008,.001][index]*market+[.003,.005,.01,.018,.008,.007][index]*shock
 const open=round(close*Math.exp(normal(v)*.003))
 close=round(close*Math.exp(move))
 const high=round(Math.max(close,open)*(1+.008*v()))
 const low=round(Math.min(close,open)*(1-.008*v()))
 rows.push({date:day.toISOString().slice(0,10),open,high,low,close,volume:Math.round((.4+v()+Math.abs(move)*30)*1e7)})
 }
 return normalize(symbol,'Synthetic · seed '+seed,'synthetic',rows)
}
export const samples=universe.map(symbol=>generate(symbol))
