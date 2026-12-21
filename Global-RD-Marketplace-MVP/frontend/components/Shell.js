import Nav from './Nav';
export default function Shell({children}){return <><Nav/><main className="max-w-7xl mx-auto px-5 py-8">{children}</main></>}
