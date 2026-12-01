import { currentUser } from "@/lib/server/auth";
import { database } from "@/lib/server/db";
import { readStoredImage } from "@/lib/server/storage";

export async function GET(_request: Request, {params}: {params:Promise<{id:string}>}) {
  try {
    if (!await currentUser()) return new Response(null,{status:401});
    const {id}=await params;
    if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return new Response(null,{status:404});
    const result=await database().query("select storage_path from public.gallery_images where id=$1",[id]);
    if (!result.rows[0]) return new Response(null,{status:404});
    const image=await readStoredImage(result.rows[0].storage_path);
    return new Response(Buffer.from(image.bytes),{headers:{"Content-Type":image.contentType,"Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}});
  } catch {return new Response(null,{status:503});}
}
