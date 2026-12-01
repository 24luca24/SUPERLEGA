import {NextResponse} from "next/server";
import {currentUser,isSameOrigin} from "@/lib/server/auth";
import {AccountError,createAccounts} from "@/lib/server/accounts";
export async function POST(request:Request){
  if(!isSameOrigin(request))return NextResponse.json({error:"Origine non valida."},{status:403});
  try{
    const user=await currentUser();
    if(!user)return NextResponse.json({error:"Accedi come arbitro."},{status:401});
    if(!user.is_admin||user.username.toLocaleLowerCase("it")!=="roberto")return NextResponse.json({error:"Operazione riservata all’arbitro."},{status:403});
    if(Number(request.headers.get("content-length"))>4096)return NextResponse.json({error:"Richiesta troppo grande."},{status:413});
    let body;try{body=await request.json();}catch{return NextResponse.json({error:"Dati non validi."},{status:400});}
    const accounts=await createAccounts(user.id,body?.accounts);
    return NextResponse.json({accounts},{status:201,headers:{"Cache-Control":"no-store"}});
  }catch(error){return NextResponse.json({error:error instanceof AccountError?error.message:"Creazione non riuscita. Riprova."},{status:error instanceof AccountError?error.status:503});}
}
