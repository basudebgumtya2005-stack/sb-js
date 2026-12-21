'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import Shell from '../components/Shell';
import {api,getUser} from '../lib/api';
export default function Home(){
 const [projects,setProjects]=useState([]),[user,setUser]=useState(null),[stats,setStats]=useState({open:0,bids:0,squads:0}),[error,setError]=useState('');
 useEffect(()=>{setUser(getUser());api('/projects').then(d=>{setProjects(d.projects);setStats(s=>({...s,open:d.projects.filter(p=>p.status==='open').length}))}).catch(e=>setError(e.message));},[]);
 return <Shell>
  <section className="rounded-3xl bg-gradient-to-r from-slate-950 to-indigo-900 text-white p-8 md:p-12">
   <p className="text-indigo-200 text-sm font-semibold uppercase tracking-widest">Global decentralized collaboration</p>
   <h1 className="text-3xl md:text-5xl font-black max-w-3xl mt-3">Build the future of research and software, together.</h1>
   <p className="text-slate-300 mt-4 max-w-2xl">A shared marketplace connecting organizations, independent developers and research squads across borders.</p>
   <div className="flex gap-3 mt-7"><Link href="/marketplace" className="bg-white text-slate-900 px-5 py-3 rounded-xl font-semibold">Explore projects</Link><Link href="/login" className="border border-white/40 px-5 py-3 rounded-xl">Join platform</Link></div>
  </section>
  <div className="grid md:grid-cols-3 gap-4 my-7">{[['Open opportunities',stats.open],['Live collaboration','Socket chat'],['Milestone workflow','Escrow demo']].map(([a,b])=><div key={a} className="bg-white border rounded-2xl p-5"><p className="text-slate-500 text-sm">{a}</p><p className="text-2xl font-bold mt-2">{b}</p></div>)}</div>
  <div className="flex items-center justify-between mb-4"><h2 className="text-2xl font-bold">Latest opportunities</h2><Link href="/marketplace" className="text-brand font-semibold">View all →</Link></div>
  {error&&<p className="text-red-600">{error} — check that the backend and databases are running.</p>}
  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{projects.slice(0,6).map(p=><Link href={`/projects/${p.id}`} key={p.id} className="bg-white rounded-2xl border p-5 hover:shadow-md transition"><div className="flex justify-between gap-3"><span className="text-xs rounded-full bg-indigo-50 text-brand px-3 py-1">{p.category}</span><span className="text-xs text-slate-500">{p.status}</span></div><h3 className="font-bold text-lg mt-4">{p.title}</h3><p className="text-slate-600 text-sm mt-2 line-clamp-3">{p.description}</p><div className="mt-5 flex justify-between text-sm"><span>By {p.owner_name}</span><b>${Number(p.budget).toLocaleString()}</b></div></Link>)}</div>
 </Shell>
}
