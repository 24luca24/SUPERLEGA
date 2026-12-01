import {PGlite} from "@electric-sql/pglite";
import {readFileSync,readdirSync} from "node:fs";
import {randomUUID} from "node:crypto";
import {beforeAll,afterAll,describe,it,expect,vi} from "vitest";
vi.mock("server-only",()=>({}));
import {createAccounts} from "@/lib/server/accounts";
import {verifyPassword} from "@/lib/server/password";
import type {MatchClient,MatchDatabase} from "@/lib/server/match-store";
let sql:PGlite;const referee=randomUUID(),other=randomUUID();
const client:MatchClient={query:(async(text:string,values?:unknown[])=>{const r=await sql.query(text,values);return {...r,rowCount:r.rows.length||r.affectedRows||0};}) as MatchClient["query"],release(){}};
const pool:MatchDatabase={async connect(){return client;}};
beforeAll(async()=>{
 sql=new PGlite();await sql.exec("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as 'select null::uuid';");
 for(const name of readdirSync("supabase/migrations").sort())await sql.exec(readFileSync(`supabase/migrations/${name}`,"utf8").replace('create extension if not exists "pgcrypto";',""));
 const player=(await sql.query<{id:string}>("insert into public.players(animal,city,display_name,role,initial_elo,current_elo) values('BASE','','BASE','striker',100,96.66666666666667) returning id")).rows[0].id;
 await sql.query("insert into public.users(id,legacy_name,username,password_hash,enabled,is_admin,player_id) values($1,'ARBITRO','ROBERTO','test',true,true,null),($2,'OTHER','OTHER','test',true,false,$3)",[referee,other,player]);
},20000);
afterAll(async()=>{await sql?.close()});
describe("referee account creation",()=>{
 it("rejects regular players and never creates an orphan player",async()=>{
  await expect(createAccounts(other,[{username:'new',password:'test',role:'defender'}],pool)).rejects.toMatchObject({status:403});
  expect((await sql.query("select * from public.players")).rows).toHaveLength(1);
 });
 it("creates uppercase names, hashed case-insensitive passwords and admission Elo",async()=>{
  const [created]=await createAccounts(referee,[{username:'  nuOvo  ',password:'  RoMa  ',role:'defender'}],pool);
  expect(created.username).toBe('NUOVO');expect(created.initialElo).toBeCloseTo(86.66666666666667,10);
  const saved=(await sql.query<{password_hash:string;is_admin:boolean;city:string}>("select u.password_hash,u.is_admin,p.city from public.users u join public.players p on p.id=u.player_id where u.id=$1",[created.id])).rows[0];
  expect(verifyPassword('rOmA',saved.password_hash)).toBe(true);expect(saved.password_hash).not.toContain('ROMA');expect(saved.city).toBe('');expect(saved.is_admin).toBe(false);
 });
 it("rejects duplicate names without orphan records",async()=>{
  const before=(await sql.query("select * from public.players")).rows.length;
  await expect(createAccounts(referee,[{username:'nUoVo',password:'test',role:'defender'}],pool)).rejects.toMatchObject({status:409});
  expect((await sql.query("select * from public.players")).rows).toHaveLength(before);
 });
 it("rejects batch creation and arbitrary roles",async()=>{
  await expect(createAccounts(referee,[{username:'one',password:'a',role:'striker'},{username:'two',password:'b',role:'defender'}],pool)).rejects.toMatchObject({status:400});
  await expect(createAccounts(referee,[{username:'BAD',password:'test',role:'admin'}],pool)).rejects.toMatchObject({status:400});
 });
 it("rolls back the player if creating the account fails",async()=>{
  const before=(await sql.query("select * from public.players")).rows.length;
  await sql.exec("create function public.reject_account() returns trigger language plpgsql as $$ begin raise exception 'test failure'; end $$;create trigger reject_account before insert on public.users for each row execute function public.reject_account();");
  try{await expect(createAccounts(referee,[{username:'ROLLBACK',password:'test',role:'defender'}],pool)).rejects.toThrow(/test failure/);}
  finally{await sql.exec("drop trigger reject_account on public.users;drop function public.reject_account();");}
  expect((await sql.query("select * from public.players")).rows).toHaveLength(before);
 });
});
