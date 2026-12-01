import {chromium,type BrowserContext,type APIResponse} from "playwright";
import {readFileSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {Pool} from "pg";
import assert from "node:assert/strict";
async function localCookie(context:BrowserContext,response:APIResponse,origin:string){
 const url=new URL(origin);if(url.protocol!=="http:"||!["localhost","127.0.0.1"].includes(url.hostname))return;
 const token=response.headers()["set-cookie"]?.match(/superlega_session=([a-f0-9]{64})/i)?.[1];assert(token);
 await context.clearCookies();await context.addCookies([{name:"superlega_session",value:token,domain:url.hostname,path:"/",secure:false,httpOnly:true,sameSite:"Lax"}]);
}
async function main(){
 const origin=process.env.SMOKE_ORIGIN??"http://127.0.0.1:3100",username=`TEST-${randomUUID()}`.toUpperCase(),password=`CITY-${randomUUID()}`;
 const connectionString=process.env.DB_PASSWORD?process.env.CONNECTION_STRING!.replace(/\[(?:YOUR-PASSWORD|PASSWORD)\]/g,encodeURIComponent(process.env.DB_PASSWORD)):process.env.CONNECTION_STRING;
 const pool=new Pool({connectionString,max:1});const browser=await chromium.launch({channel:"chrome",headless:true});const referee=await browser.newContext({viewport:{width:320,height:740}}),player=await browser.newContext();
 try{
  const credentials=JSON.parse(readFileSync("data/referee.local.json","utf8"));
  const login=await referee.request.post(origin+"/api/auth/login",{headers:{origin},form:{username:credentials.username.toLowerCase(),password:credentials.password.toLowerCase()},maxRedirects:0});assert.equal(login.status(),303);await localCookie(referee,login,origin);
  const page=await referee.newPage();await page.goto(origin+"/classifica");await page.getByRole("button",{name:"Crea utente",exact:true}).waitFor();
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.getByRole("button",{name:"Crea utente",exact:true}).click();const modal=page.getByRole("dialog");
  await modal.getByLabel("Nome",{exact:true}).fill(username.toLowerCase());await modal.getByLabel("Password",{exact:true}).fill(password.toLowerCase());
  assert.equal(await modal.getByLabel("Nome",{exact:true}).inputValue(),username);assert.equal(await modal.getByLabel("Password",{exact:true}).inputValue(),password.toUpperCase());
  await modal.getByRole("combobox").selectOption("defender");
  const saved=page.waitForResponse(r=>r.url().endsWith("/api/users")&&r.request().method()==="POST");await modal.getByRole("button",{name:"Crea utente",exact:true}).click();assert.equal((await saved).status(),201);
  await modal.getByRole("status").waitFor();
  const duplicate=await referee.request.post(origin+"/api/users",{headers:{origin},data:{accounts:[{username:username.toLowerCase(),password,role:"defender"}]}});assert.equal(duplicate.status(),409);
  const playerLogin=await player.request.post(origin+"/api/auth/login",{headers:{origin},form:{username:username.toLowerCase(),password:password.toLowerCase()},maxRedirects:0});assert.equal(playerLogin.status(),303);assert(!playerLogin.headers().location?.includes("errore"));await localCookie(player,playerLogin,origin);
  const me=await player.request.get(origin+"/api/auth/me");assert.equal((await me.json()).username,username);
  assert.equal((await player.request.post(origin+"/api/users",{headers:{origin},data:{accounts:[]}})).status(),403);
  const ordinary=await player.newPage();await ordinary.goto(origin+"/classifica");await ordinary.getByRole("heading",{name:/classifica/i}).first().waitFor();assert.equal(await ordinary.getByRole("button",{name:"Crea utente",exact:true}).count(),0);
  await ordinary.goto(origin+"/login");await ordinary.getByLabel("Nome / animale").fill("MiXeD");await ordinary.getByLabel("Password / città").fill("VaReSe");assert.equal(await ordinary.getByLabel("Nome / animale").inputValue(),"MIXED");assert.equal(await ordinary.getByLabel("Password / città").inputValue(),"VARESE");
  console.log("Accounts: referee-only mobile form, uppercase inputs, real account creation, lowercase login, duplicate rejection and player permissions PASS.");
 }finally{
  for(const context of [referee,player])await context.request.post(origin+"/api/auth/logout",{headers:{origin},maxRedirects:0}).catch(()=>undefined);
  const removed=await pool.query("delete from public.users where username=$1 and legacy_name like 'CUSTOM:%' returning player_id",[username]);for(const row of removed.rows)await pool.query("delete from public.players where id=$1",[row.player_id]);
  await browser.close();await pool.end();
 }
}
main().catch(error=>{console.error(error instanceof Error?error.message.split("Call log:")[0]:"Verifica account fallita");process.exitCode=1;});
