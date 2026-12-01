import { NextResponse } from "next/server";
import { currentUser, isSameOrigin } from "@/lib/server/auth";
import { database } from "@/lib/server/db";
import { deleteAvatar, uploadGalleryImage } from "@/lib/server/storage";
import { avatarType } from "@/lib/domain/avatar";
import { galleryText, MAX_GALLERY_BYTES } from "@/lib/domain/gallery";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({error:"Origine non valida."},{status:403});
  let uploaded: string | undefined;
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({error:"Accedi per aggiungere una foto."},{status:401});
    if (Number(request.headers.get("content-length")) > MAX_GALLERY_BYTES+65536) return NextResponse.json({error:"La foto deve essere di massimo 1 MB."},{status:413});
    let form: FormData;
    try { form=await request.formData(); } catch {return NextResponse.json({error:"Dati di caricamento non validi."},{status:400});}
    let text: ReturnType<typeof galleryText>;
    try {text=galleryText(form.get("title"),form.get("description"));}
    catch(error) {return NextResponse.json({error:(error as Error).message},{status:400});}
    const file=form.get("photo");
    if (!(file instanceof File) || !file.size) return NextResponse.json({error:"Scegli una foto JPG, PNG o WebP."},{status:400});
    if (file.size>MAX_GALLERY_BYTES) return NextResponse.json({error:"La foto deve essere di massimo 1 MB."},{status:413});
    const bytes=new Uint8Array(await file.arrayBuffer());
    try {avatarType(bytes,MAX_GALLERY_BYTES);} catch {return NextResponse.json({error:"Sono ammesse foto JPG, PNG o WebP."},{status:400});}
    uploaded=await uploadGalleryImage(user.id,bytes);
    const saved=await database().query(`insert into public.gallery_images(storage_path,title,description,uploader_user_id)
      select $1,$2,$3,id from public.users where id=$4 and enabled returning id`,[uploaded,text.title,text.description,user.id]);
    if (!saved.rows[0]) throw new Error("Account non disponibile");
    return NextResponse.json({id:saved.rows[0].id},{status:201,headers:{"Cache-Control":"no-store"}});
  } catch {
    if (uploaded) await deleteAvatar(uploaded).catch(()=>undefined);
    return NextResponse.json({error:"Caricamento non riuscito. Riprova tra poco."},{status:503});
  }
}
