export const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:4000';
export function getToken(){if(typeof window==='undefined')return '';return localStorage.getItem('market_token')||''}
export function getUser(){if(typeof window==='undefined')return null;try{return JSON.parse(localStorage.getItem('market_user')||'null')}catch{return null}}
export function saveSession(data){localStorage.setItem('market_token',data.token);localStorage.setItem('market_user',JSON.stringify(data.user))}
export function logout(){localStorage.removeItem('market_token');localStorage.removeItem('market_user');window.location.href='/login'}
export async function api(path,options={}) {
 const token=getToken();
 const res=await fetch(`${API}/api${path}`,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{ } ),...(options.headers||{})},cache:'no-store'});
 const data=await res.json().catch(()=>({message:'Unexpected server response'}));
 if(!res.ok)throw new Error(data.message||'Request failed');
 return data;
}
