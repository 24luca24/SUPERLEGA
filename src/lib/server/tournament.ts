import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "./auth";
import { database } from "./db";
import { PLAYER_RATING_SELECT, playerFromRow } from "./player-row";
import { eloDeltaFromRow, type EloEventRow } from "./elo-row";
import type { MatchRecord, Player, PlayerEloDelta } from "@/types/domain";
export async function loadTournament({ includeEloEvents = false }: { includeEloEvents?: boolean } = {}): Promise<{ players:Player[]; matches:(MatchRecord & { eloDeltas: PlayerEloDelta[] })[] }> {
  if (!await currentUser()) redirect("/login");
  const pool=database();
  const [roster,games,goals]=await Promise.all([
    pool.query(PLAYER_RATING_SELECT),
    pool.query(`select m.*${includeEloEvents ? ", coalesce((select jsonb_agg(to_jsonb(e) order by e.player_id) from public.elo_events e where e.match_id=m.id),'[]'::jsonb) as elo_events" : ""} from public.matches m where m.status='completed' order by m.history_order nulls last,m.completed_at,m.id`),
    pool.query("select g.match_id,g.player_id,g.goals from public.match_goals g join public.matches m on m.id=g.match_id where m.status='completed'")
  ]);
  const players:Player[]=roster.rows.map(playerFromRow);
  const scoreByMatch=new Map<string,Record<string,number>>();
  for(const row of goals.rows) {
    const score=scoreByMatch.get(row.match_id)??{};
    score[row.player_id]=row.goals;
    scoreByMatch.set(row.match_id,score);
  }
  const matches=games.rows.map((r)=>({id:r.id,status:r.status,ratingPolicy:r.rating_policy,historyOrder:r.history_order??undefined,home:{strikerId:r.home_striker_id,defenderId:r.home_defender_id},away:{strikerId:r.away_striker_id,defenderId:r.away_defender_id},goals:scoreByMatch.get(r.id)??{},createdAt:r.created_at.toISOString(),completedAt:r.completed_at?.toISOString(),version:r.version,seasonId:r.season_id,eloDeltas:((r.elo_events ?? []) as EloEventRow[]).map(eloDeltaFromRow)}));
  return {players,matches};
}
