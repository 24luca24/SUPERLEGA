"use client";
import {useId,useRef,useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Plus,X} from "lucide-react";
import {UppercaseInput} from "@/components/uppercase-input";

export function CreateUsers({mobile=false}:{mobile?:boolean}){
  const dialog=useRef<HTMLDialogElement>(null),form=useRef<HTMLFormElement>(null),busy=useRef(false),id=useId();
  const count=1;
  const [saving,setSaving]=useState(false),[error,setError]=useState("");
  const [created,setCreated]=useState<{username:string;initialElo:number}[]>([]);
  const router=useRouter();
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(busy.current)return;
    const data=new FormData(event.currentTarget);
    const accounts=Array.from({length:count},(_,i)=>({username:data.get(`username-${i}`),password:data.get(`password-${i}`),role:data.get(`role-${i}`)}));
    busy.current=true;setSaving(true);setError("");setCreated([]);
    try{
      const response=await fetch("/api/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({accounts})});
      const result=await response.json();if(!response.ok)throw new Error(result.error??"Creazione non riuscita.");
      form.current?.reset();setCreated(result.accounts);router.refresh();
    }catch(error){setError(error instanceof Error?error.message:"Creazione non riuscita.");}
    finally{busy.current=false;setSaving(false);}
  }
  return <>
    <button type="button" aria-label="Crea utente" onClick={()=>{setError("");setCreated([]);dialog.current?.showModal();}} className={mobile?"flex min-w-0 flex-1 flex-col items-center rounded-lg px-1 py-2 text-[10px] text-gold":"mt-3 flex w-full items-center gap-2 rounded-xl bg-accent px-3 py-2 font-semibold text-white"}><Plus size={18}/>{mobile?"Utenti":"Nuovo utente"}</button>
    <dialog ref={dialog} aria-labelledby={id} onCancel={event=>{if(busy.current)event.preventDefault();}} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-panel p-5 text-text-primary backdrop:bg-black/70">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 id={id} className="text-3xl text-gold">Nuovo utente</h2><button type="button" aria-label="Chiudi" disabled={saving} onClick={()=>dialog.current?.close()} className="p-2 disabled:opacity-40"><X/></button></div>
      <p className="mb-4 text-sm text-text-muted">Nome e password vengono convertiti in maiuscolo. L’ELO iniziale è assegnato automaticamente.</p>
      {created.length>0&&<div role="status" className="mb-4 rounded-xl bg-panel-soft p-3">{created.map(user=><p key={user.username}>Creato {user.username} · ELO {user.initialElo.toLocaleString("it-IT",{maximumFractionDigits:2})}</p>)}</div>}
      {error&&<p role="alert" className="mb-3 text-red-300">{error}</p>}
      <form ref={form} onSubmit={event=>void submit(event)} className="space-y-4">
        <fieldset disabled={saving} className="space-y-4 disabled:opacity-60">
          {Array.from({length:count},(_,i)=><fieldset key={i} className="space-y-3 rounded-xl border border-white/10 p-3"><legend className="px-2">Dati utente</legend>
            <label className="block space-y-1"><span>Nome</span><UppercaseInput name={`username-${i}`} required maxLength={100} autoComplete="off" className="w-full rounded-xl border border-white/15 bg-panel-soft p-3"/></label>
            <label className="block space-y-1"><span>Password</span><UppercaseInput name={`password-${i}`} type="password" required maxLength={100} autoComplete="new-password" className="w-full rounded-xl border border-white/15 bg-panel-soft p-3"/></label>
            <label className="block space-y-1"><span>Ruolo</span><select name={`role-${i}`} required defaultValue="" className="w-full rounded-xl border border-white/15 bg-panel-soft p-3"><option value="" disabled>Scegli il ruolo</option><option value="striker">Attaccante</option><option value="defender">Difensore</option></select></label>
          </fieldset>)}
          <button type="submit" className="w-full rounded-xl bg-accent px-5 py-3 font-bold text-white">{saving?"Creazione…":"Crea utente"}</button>
        </fieldset>
      </form>
    </dialog>
  </>;
}
