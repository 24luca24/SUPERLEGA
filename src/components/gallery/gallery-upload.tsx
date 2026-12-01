"use client";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { GALLERY_DESCRIPTION_LIMIT, GALLERY_TITLE_LIMIT, MAX_GALLERY_BYTES } from "@/lib/domain/gallery";

export function GalleryUpload() {
  const dialog=useRef<HTMLDialogElement>(null), form=useRef<HTMLFormElement>(null), busy=useRef(false);
  const [saving,setSaving]=useState(false),[error,setError]=useState("");
  const router=useRouter();
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();if(busy.current)return;
    const data=new FormData(event.currentTarget),file=data.get("photo");
    if(!(file instanceof File)||!file.size){setError("Scegli una foto.");return;}
    if(file.size>MAX_GALLERY_BYTES){setError("La foto deve essere di massimo 1 MB.");return;}
    busy.current=true;setSaving(true);setError("");
    try {
      const response=await fetch("/api/gallery",{method:"POST",body:data});
      if(response.status===401){router.push("/login");return;}
      const result=await response.json();
      if(!response.ok)throw new Error(result.error??"Caricamento non riuscito.");
      form.current?.reset();dialog.current?.close();router.refresh();
    }catch(error){setError(error instanceof Error?error.message:"Caricamento non riuscito. Riprova.");}
    finally{busy.current=false;setSaving(false);}
  }
  return <>
    <button type="button" aria-label="Aggiungi foto" onClick={()=>{setError("");dialog.current?.showModal();}} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-white"><Plus size={26}/></button>
    <dialog ref={dialog} aria-labelledby="gallery-upload-title" onCancel={(event)=>{if(busy.current)event.preventDefault();}} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-white/15 bg-panel p-5 text-text-primary backdrop:bg-black/70">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 id="gallery-upload-title" className="text-3xl text-gold">Aggiungi una foto</h2><button type="button" aria-label="Chiudi" disabled={saving} onClick={()=>dialog.current?.close()} className="rounded-lg p-2 disabled:opacity-40"><X/></button></div>
      <form ref={form} onSubmit={(event)=>void submit(event)} className="space-y-4">
        {error&&<p role="alert" className="text-red-300">{error}</p>}
        <fieldset disabled={saving} className="space-y-4 disabled:opacity-60">
          <label className="block space-y-2"><span>Foto</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required className="block w-full text-sm" onChange={(event)=>setError(event.target.files?.[0]&&event.target.files[0].size>MAX_GALLERY_BYTES?"La foto deve essere di massimo 1 MB.":"")}/><span className="block text-xs text-text-muted">JPG, PNG o WebP · massimo 1 MB</span></label>
          <label className="block space-y-2"><span>Titolo</span><input name="title" required maxLength={GALLERY_TITLE_LIMIT} className="w-full rounded-xl border border-white/15 bg-panel-soft p-3"/></label>
          <label className="block space-y-2"><span>Descrizione</span><textarea name="description" required maxLength={GALLERY_DESCRIPTION_LIMIT} rows={4} className="w-full resize-y rounded-xl border border-white/15 bg-panel-soft p-3"/></label>
          <button type="submit" className="w-full rounded-xl bg-accent px-5 py-3 font-bold text-white">{saving?"Caricamento…":"Pubblica foto"}</button>
        </fieldset>
      </form>
    </dialog>
  </>;
}
