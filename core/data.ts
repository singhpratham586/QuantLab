export type Bar={date:string;open:number;high:number;low:number;close:number;volume:number}
export type Series={symbol:string;source:string;adjustment:'synthetic'|'adjusted'|'unadjusted';bars:Bar[];duplicates:number;gaps:number;version:string}
export const columns=['date','open','high','low','close','volume'] as const
export function fingerprint(value:unknown) {
 let id=2166136261
 for(const char of JSON.stringify(value)) id=Math.imul(id^char.charCodeAt(0),16777619)
 return (id>>>0).toString(16).padStart(8,'0')
}
export function iso(value:string){
 if(!/^\d{4}-\d\d-\d\d$/.test(value)||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,10)!==value) throw Error('Use valid YYYY-MM-DD dates.')
 return value
}
