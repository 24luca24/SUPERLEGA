import "server-only";
import { randomUUID } from "node:crypto";
import { database } from "./db";
import { hashPassword, normalizeIdentity } from "./password";
import { accountInput } from "@/lib/domain/identity";
import type { MatchDatabase } from "./match-store";

export class AccountError extends Error {constructor(public status:number,message:string){super(message);}}
export async function createAccounts(actorId:string,raw:unknown,pool:MatchDatabase=database()){
  if(!Array.isArray(raw)||raw.length!==1)throw new AccountError(400,"Inserisci un utente alla volta.");
  let entries:ReturnType<typeof accountInput>[];
  try{entries=raw.map(entry=>{if(!entry||typeof entry!=="object")throw new Error("Dati utente non validi.");return accountInput(entry);});}
  catch(error){throw new AccountError(400,(error as Error).message);}
  if(new Set(entries.map(e=>normalizeIdentity(e.username))).size!==entries.length)throw new AccountError(409,"I nomi devono essere diversi.");
  const client=await pool.connect();
  try{
    await client.query("begin");await client.query("select pg_advisory_xact_lock(731809)");
    const actor=await client.query("select id from public.users where id=$1 and enabled and is_admin and username_norm='roberto' for share",[actorId]);
    if(!actor.rows[0])throw new AccountError(403,"Solo l’arbitro ROBERTO può creare utenti.");
    const result=[];
    for(const entry of entries){
      const duplicate=await client.query("select id from public.users where username_norm=$1",[normalizeIdentity(entry.username)]);
      if(duplicate.rows[0])throw new AccountError(409,`Il nome ${entry.username} è già utilizzato.`);
      // The database trigger fixes the admission rating under the same lock.
      const player=await client.query("insert into public.players(animal,city,display_name,role) values($1,'',$1,$2) returning id,initial_elo",[entry.username,entry.role]);
      const id=randomUUID();
      await client.query("insert into public.users(id,legacy_name,username,player_id,password_hash,enabled,is_admin) values($1,$2,$3,$4,$5,true,false)",[id,`CUSTOM:${id}`,entry.username,player.rows[0].id,hashPassword(entry.password)]);
      result.push({id,username:entry.username,playerId:player.rows[0].id,role:entry.role,initialElo:Number(player.rows[0].initial_elo)});
    }
    await client.query("commit");return result;
  }catch(error){await client.query("rollback").catch(()=>undefined);throw error;}
  finally{client.release();}
}
