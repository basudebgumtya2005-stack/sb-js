'use client';
import Link from 'next/link';
import {logout,getUser} from '../lib/api';
export default function Nav(){
 const user=getUser();
 return <header className="bg-white border-b"><div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between">
 <Link href="/" className="font-black text-xl tracking-tight text-brand">OpenR&D<span className="text-ink">.</span></Link>
 <nav className="flex items-center gap-4 text-sm"><Link href="/">Dashboard</Link><Link href="/marketplace">Marketplace</Link><Link href="/squads">Squads</Link>{user?<><span className="text-slate-500 hidden sm:inline">{user.name} · {user.role}</span><button onClick={logout} className="rounded-lg bg-slate-100 px-3 py-2">Log out</button></>:<Link className="rounded-lg bg-brand text-white px-3 py-2" href="/login">Sign in</Link>}</nav>
 </div></header>
}
