import Image from "next/image";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/server/auth";
import { database } from "@/lib/server/db";
import { GalleryUpload } from "@/components/gallery/gallery-upload";

async function Gallery() {
  if(!await currentUser())redirect("/login");
  const result=await database().query<{id:string;title:string|null;description:string|null;author:string|null;created_at:Date}>(`select g.id,g.title,g.description,u.username as author,g.created_at
    from public.gallery_images g left join public.users u on u.id=g.uploader_user_id order by g.created_at desc,g.id desc`);
  return <div className="space-y-4">
    <section className="panel flex items-start justify-between gap-3 p-4"><div><h1 className="text-4xl text-gold">Galleria sfottò</h1><p className="text-sm text-text-muted">Foto, ricordi e momenti della Superlega.</p></div><GalleryUpload/></section>
    {!result.rows.length?<section className="panel p-6 text-text-muted">Nessuna foto ancora. Premi + per aggiungere la prima.</section>:<section aria-label="Foto della Superlega" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {result.rows.map((photo)=><article key={photo.id} className="panel min-w-0 overflow-hidden">
        <a href={`/api/gallery/${photo.id}/image`} target="_blank" rel="noopener noreferrer" aria-label={`Apri foto: ${photo.title??"Foto Superlega"}`}><Image unoptimized src={`/api/gallery/${photo.id}/image`} alt={photo.title??"Foto Superlega"} width={600} height={450} className="h-56 w-full bg-panel-soft object-contain"/></a>
        <div className="space-y-2 break-words p-4"><h2 className="text-2xl text-gold">{photo.title??"Foto Superlega"}</h2><p className="whitespace-pre-wrap text-sm">{photo.description}</p><p className="text-xs text-text-muted">{photo.author??"Superlega"} · {new Date(photo.created_at).toLocaleDateString("it-IT",{timeZone:"Europe/Zurich"})}</p></div>
      </article>)}
    </section>}
  </div>;
}
export default function GalleriaPage(){return <Suspense fallback={<p role="status">Caricamento galleria…</p>}><Gallery/></Suspense>;}
