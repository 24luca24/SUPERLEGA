import {chromium} from "playwright";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {Pool} from "pg";
import assert from "node:assert/strict";
import {deleteAvatar} from "../src/lib/server/storage";
import {MAX_GALLERY_BYTES} from "../src/lib/domain/gallery";

async function main(){
  const origin=process.env.SMOKE_ORIGIN??"http://127.0.0.1:3100";
  const connectionString=process.env.DB_PASSWORD?process.env.CONNECTION_STRING!.replace(/\[(?:YOUR-PASSWORD|PASSWORD)\]/g,encodeURIComponent(process.env.DB_PASSWORD)):process.env.CONNECTION_STRING;
  const pool=new Pool({connectionString,max:1});
  const user=JSON.parse(readFileSync("data/roster.local.json","utf8"))[0];
  const title=`Verifica galleria ${randomUUID()}`;
  const browser=await chromium.launch({channel:"chrome",headless:true});
  const context=await browser.newContext({viewport:{width:390,height:844}});
  try{
    const login=await context.request.post(origin+"/api/auth/login",{headers:{origin},form:{username:user.username,password:user.city},maxRedirects:0});assert.equal(login.status(),303);
    if(new URL(origin).protocol==="http:"&&["localhost","127.0.0.1"].includes(new URL(origin).hostname)){
      const token=login.headers()["set-cookie"]?.match(/superlega_session=([a-f0-9]{64})/i)?.[1];assert(token);
      await context.clearCookies();await context.addCookies([{name:"superlega_session",value:token,domain:new URL(origin).hostname,path:"/",httpOnly:true,secure:false,sameSite:"Lax"}]);
    }
    const oversized=Buffer.alloc(MAX_GALLERY_BYTES+1);oversized.set([137,80,78,71,13,10,26,10]);
    const response=await context.request.post(origin+"/api/gallery",{headers:{origin},multipart:{title,description:"Verifica limite",photo:{name:"large.png",mimeType:"image/png",buffer:oversized}}});assert.equal(response.status(),413);
    const page=await context.newPage();await page.goto(origin+"/galleria");
    await page.getByRole("button",{name:"Aggiungi foto",exact:true}).click();
    await page.getByRole("dialog").waitFor();await page.getByLabel("Titolo",{exact:true}).fill(title);await page.getByLabel("Descrizione",{exact:true}).fill("Foto di verifica: sarà rimossa automaticamente.");
    await page.locator('input[name="photo"]').setInputFiles({name:"large.png",mimeType:"image/png",buffer:oversized});
    await page.getByRole("alert").filter({hasText:"massimo 1 MB"}).waitFor();
    await page.locator('input[name="photo"]').setInputFiles("public/icons/superlega-192.png");
    const saved=page.waitForResponse(r=>r.url().endsWith("/api/gallery")&&r.request().method()==="POST");
    await page.getByRole("button",{name:"Pubblica foto",exact:true}).click();
    const uploaded=await saved;assert.equal(uploaded.status(),201);const {id}=await uploaded.json();
    await page.getByRole("heading",{name:title,exact:true}).waitFor();await page.reload();
    await page.getByRole("heading",{name:title,exact:true}).waitFor();
    await page.waitForFunction(t=>{const img=[...document.images].find(i=>i.alt===t);return !!img?.complete&&img.naturalWidth>0;},title);
    const anonymous=await browser.newContext();
    try{assert.equal((await anonymous.request.get(`${origin}/api/gallery/${id}/image`)).status(),401);
      assert.equal((await anonymous.request.post(origin+"/api/gallery",{headers:{origin},multipart:{title,description:"No access"}})).status(),401);
    }finally{await anonymous.close();}
    console.log("Gallery: mobile upload, title/description, storage read, refresh persistence, 1 MB validation and authenticated access PASS.");
  }finally{
    const rows=await pool.query("delete from public.gallery_images where title=$1 and uploader_user_id=(select id from public.users where username=$2) returning storage_path",[title,user.username]);
    for(const row of rows.rows)await deleteAvatar(row.storage_path);
    await context.request.post(origin+"/api/auth/logout",{headers:{origin},maxRedirects:0}).catch(()=>undefined);
    await browser.close();await pool.end();
  }
}
main().catch(error=>{console.error(error instanceof Error?error.message.split("Call log:")[0]:"Verifica galleria fallita");process.exitCode=1;});
