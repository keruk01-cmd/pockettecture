export type Weather={time:number;code:number;cloud:number;wind:number;direction:number;rain:number;snow:number};
export const WEATHER_URL='https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,rain,showers,snowfall&timeformat=unixtime&timezone=Asia%2FSeoul';
export function parseWeather(data:unknown,now=Date.now()):Weather|null{
 const c=(data as {current?:Record<string,unknown>})?.current;if(!c)return null;
 const keys=['time','weather_code','cloud_cover','wind_speed_10m','wind_direction_10m','rain','showers','snowfall'];if(!keys.every(k=>typeof c[k]==='number'&&Number.isFinite(c[k])))return null;
 const n=c as Record<string,number>;if(Math.abs(now-n.time*1000)>90*60000||n.cloud_cover<0||n.cloud_cover>100||n.wind_speed_10m<0||n.rain<0||n.showers<0||n.snowfall<0)return null;
 return {time:n.time*1000,code:n.weather_code,cloud:n.cloud_cover/100,wind:n.wind_speed_10m/3.6,direction:n.wind_direction_10m*Math.PI/180,rain:n.rain+n.showers,snow:n.snowfall};
}
export function precipitation(w:Weather|null){if(!w)return 'none';if(w.snow>0||[71,73,75,77,85,86].includes(w.code))return 'snow';if(w.rain>0||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(w.code))return 'rain';return 'none';}
