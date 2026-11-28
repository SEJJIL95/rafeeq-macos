export type PersonalTrack={id:string;name:string;blob:Blob};
const database=()=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('rafeeq-personal-audio',1);r.onupgradeneeded=()=>r.result.createObjectStore('tracks',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
async function request<T>(mode:IDBTransactionMode,action:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{const db=await database();return new Promise((resolve,reject)=>{const tx=db.transaction('tracks',mode),r=action(tx.objectStore('tracks'));tx.oncomplete=()=>{db.close();resolve(r.result)};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||new Error('تعذر حفظ الصوت'))}})}
export const listPersonalTracks=()=>request<PersonalTrack[]>('readonly',s=>s.getAll());
export const getPersonalTrack=(id:string)=>request<PersonalTrack|undefined>('readonly',s=>s.get(id));
export const deletePersonalTrack=(id:string)=>request('readwrite',s=>s.delete(id));
export function validateAudioFile(file:File){if(!file.type.startsWith('audio/')&&!/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(file.name))throw new Error('اختر ملفًا صوتيًا.');if(!file.size||file.size>30*1024*1024)throw new Error('اختر ملفًا غير فارغ لا يتجاوز ٣٠ ميجابايت.');}
export async function addPersonalTrack(file:File){validateAudioFile(file);const track={id:crypto.randomUUID(),name:file.name,blob:file};await request('readwrite',s=>s.put(track));return track}
