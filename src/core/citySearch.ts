export type CityResult={name:string;country:string;countryCode:string;region:string;latitude:number;longitude:number;timeZone:string};
export function parseCities(data:unknown):CityResult[]{
 if(!data||typeof data!=='object')throw Error('invalid response');
 const values=(data as {results?:unknown}).results;if(values===undefined)return [];if(!Array.isArray(values))throw Error('invalid results');
 return values.flatMap((value):CityResult[]=>{if(!value||typeof value!=='object')return [];const v=value as Record<string,unknown>;if(typeof v.feature_code==='string'&&!v.feature_code.startsWith('PPL'))return [];
 if(typeof v.name!=='string'||!v.name.trim()||typeof v.country!=='string'||typeof v.latitude!=='number'||!Number.isFinite(v.latitude)||Math.abs(v.latitude)>89||typeof v.longitude!=='number'||!Number.isFinite(v.longitude)||Math.abs(v.longitude)>180||typeof v.timezone!=='string')return [];
 try{new Intl.DateTimeFormat('en',{timeZone:v.timezone}).format()}catch{return []}
 return [{name:v.name,country:v.country,countryCode:typeof v.country_code==='string'&&/^[a-z]{2}$/i.test(v.country_code)?v.country_code.toUpperCase():'',region:typeof v.admin1==='string'?v.admin1:'',latitude:v.latitude,longitude:v.longitude,timeZone:v.timezone}];});
}
export async function searchCities(query:string,signal:AbortSignal){
 const name=query.trim();if(name.length<2||name.length>100)throw Error('query length');
 const url=new URL('https://geocoding-api.open-meteo.com/v1/search');url.search=new URLSearchParams({name,count:'10',language:'ar',format:'json'}).toString();
 const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('service unavailable');return parseCities(await response.json());
}
