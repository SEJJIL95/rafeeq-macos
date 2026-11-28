export function parseCoordinatePair(value:string):{latitude:number;longitude:number}|null{
 const text=value.normalize('NFKC').trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/٫/g,'.').replace(/−/g,'-');
 const number='([+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+))';const match=text.match(new RegExp('^'+number+'(?:\\s*[,،;]\\s*|\\s+)'+number+'$'));
 if(!match)return null;const latitude=Number(match[1]),longitude=Number(match[2]);return Number.isFinite(latitude)&&Math.abs(latitude)<=89&&Number.isFinite(longitude)&&Math.abs(longitude)<=180?{latitude,longitude}:null;
}
