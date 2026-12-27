import { getDataset } from './store';

// A delayed download must belong to the same release as the active shell.
const pending=new Map<string,Promise<unknown>>();
export function verifiedData<T extends {schema_version:number}>(name:string, exchange=false):Promise<T>{
  const file=name+'.json';
  const {manifest}=getDataset();
  const checksum=(exchange ? manifest.api : manifest).checksums[file];
  if(!checksum)return Promise.reject(new Error('Unknown data file'));
  if(!pending.has(checksum))pending.set(checksum,(async()=>{
    const response=await fetch(import.meta.env.BASE_URL+(exchange?'api/v1/':'data/')+file,{cache:'no-cache'});
    if(!response.ok)throw Error('Data unavailable');
    const raw=await response.arrayBuffer();
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
    if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==checksum)throw Error('Content mismatch');
    const data:T=JSON.parse(new TextDecoder().decode(raw));
    if(data.schema_version!==1)throw Error('Unsupported schema');
    return data;
  })().catch(error=>{pending.delete(checksum);throw error;}));
  return pending.get(checksum) as Promise<T>;
}

