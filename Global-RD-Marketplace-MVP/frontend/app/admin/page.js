'use client';
import {useEffect,useState} from 'react';
import Shell from '../../components/Shell';
import {api} from '../../lib/api';
export default function Admin(){const [stats,setStats]=useState(null),[error,setError]=useState('');useEffect(()=>{api('/admin/stats').then(setStats).catch(e=>setError(e.message))},[]);return <Shell><h1 className="text-3xl font-black">Admin overview</h1>{error&&<p className="text-red-600 mt-4">{error}. Admin role is required.</p>}{stats&&<div className="grid md:grid-cols-4 gap-4 mt-6">{Object.entries(stats).map(([k,v])=><div key={k} className="bg-white border rounded-2xl p-6"><p className="text-slate-500 capitalize">{k}</p><p className="text-3xl font-black mt-2">{v}</p></div>)}</div>}</Shell>}
