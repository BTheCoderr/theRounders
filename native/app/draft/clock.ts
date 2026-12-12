export function utcDay(now:Date=new Date()){return now.toISOString().slice(0,10)}
export function validDay(day:unknown):day is string{
 if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const time=Date.parse(day+"T00:00:00Z");
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day;
}
