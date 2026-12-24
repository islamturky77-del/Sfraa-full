export type ReelEdit={
 trimStart:number;trimEnd:number|null;fit:'cover'|'contain';rotate:0|90|180|270;speed:number;
 filter:string;brightness:number;contrast:number;saturation:number;muted:boolean;volume:number;coverTime:number;
 text:string;textPos:'top'|'center'|'bottom';textSize:number;textColor:string;
 location:string;showDate:boolean;date:string;route:string;distance:string;cost:string;showFlag:boolean;
 exported?:boolean;
};
export const defaultReelEdit:ReelEdit={trimStart:0,trimEnd:null,fit:'cover',rotate:0,speed:1,filter:'natural',brightness:100,contrast:100,saturation:100,muted:false,volume:80,coverTime:0,text:'',textPos:'bottom',textSize:28,textColor:'#ffffff',location:'',showDate:false,date:new Date().toISOString().slice(0,10),route:'',distance:'',cost:'',showFlag:true};
export const REEL_FILTERS:{key:string;label:string;css:string}[]=[
 {key:'natural',label:'طبيعي',css:''},{key:'warm',label:'دافئ',css:'sepia(.28) saturate(1.15) hue-rotate(-8deg)'},
 {key:'vivid',label:'حيوي',css:'saturate(1.45) contrast(1.08)'},{key:'sunset',label:'غروب',css:'sepia(.45) saturate(1.35) hue-rotate(-18deg) brightness(1.03)'},
 {key:'night',label:'ليلي',css:'brightness(.82) contrast(1.18) saturate(.85) hue-rotate(12deg)'},{key:'bw',label:'أبيض وأسود',css:'grayscale(1) contrast(1.08)'}];
export function reelFilterCss(e?:Partial<ReelEdit>|null){
 if(!e)return'';
 const base=REEL_FILTERS.find(f=>f.key===e.filter)?.css||'';
 return `${base} brightness(${(e.brightness??100)/100}) contrast(${(e.contrast??100)/100}) saturate(${(e.saturation??100)/100})`.trim();
}
export function flagEmoji(code?:string|null){
 if(!code||!/^[A-Za-z]{2}$/.test(code))return'🌍';
 return String.fromCodePoint(...code.toUpperCase().split('').map(c=>127397+c.charCodeAt(0)));
}
export function sanitizeReelEdit(raw:any):ReelEdit|null{
 if(!raw||typeof raw!=='object')return null;
 const n=(v:any,d:number,min:number,max:number)=>Math.min(max,Math.max(min,Number.isFinite(+v)?+v:d));
 const s=(v:any,max:number)=>String(v||'').slice(0,max);
 return{...defaultReelEdit,
  trimStart:n(raw.trimStart,0,0,3600),trimEnd:raw.trimEnd==null?null:n(raw.trimEnd,0,0,3600),
  fit:raw.fit==='contain'?'contain':'cover',rotate:[0,90,180,270].includes(+raw.rotate)?+raw.rotate as any:0,
  speed:[.5,1,1.5,2].includes(+raw.speed)?+raw.speed:1,filter:REEL_FILTERS.some(f=>f.key===raw.filter)?raw.filter:'natural',
  brightness:n(raw.brightness,100,50,150),contrast:n(raw.contrast,100,50,150),saturation:n(raw.saturation,100,0,200),
  muted:!!raw.muted,volume:n(raw.volume,80,0,100),coverTime:n(raw.coverTime,0,0,3600),
  text:s(raw.text,120),textPos:['top','center','bottom'].includes(raw.textPos)?raw.textPos:'bottom',
  textSize:n(raw.textSize,28,16,56),textColor:/^#[0-9a-f]{6}$/i.test(raw.textColor)?raw.textColor:'#ffffff',
  location:s(raw.location,80),showDate:!!raw.showDate,date:s(raw.date,20),route:s(raw.route,80),
  distance:s(raw.distance,30),cost:s(raw.cost,30),showFlag:raw.showFlag!==false,exported:!!raw.exported};
}
