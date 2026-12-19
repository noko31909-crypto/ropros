import { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { supabasePublicConfig } from "@/lib/supabase/public-config";
import { MAX_FILE_BYTES, type MeshFormat } from "@/lib/ftc/sim/mesh-import";
import type { ModelUnits } from "@/lib/ftc/sim/robot-model";

export const ROBOT_BUCKET = "team-robots";
export const ROBOTS_PER_TEAM = 10;
const CONTENT_TYPE: Record<MeshFormat, string> = { stl: "model/stl", obj: "model/obj", glb: "model/gltf-binary" };
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

/** Rows from team_robots(p_team) (0011). */
export const TeamRobotRow = z.object({
  id: uuid, name: z.string(), file_path: z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(stl|obj|glb)$/),
  format: z.enum(["stl", "obj", "glb"]), units: z.enum(["mm", "in", "m"]), up_axis: z.enum(["y", "z"]),
  rotation_deg: z.number().int().refine((d) => [0, 90, 180, 270].includes(d)),
  size_bytes: z.number().int().positive(), uploader: z.string(), mine: z.boolean(), uploaded: z.boolean(), created_at: z.string(),
});
export type TeamRobot = z.infer<typeof TeamRobotRow>;
const Registered = z.array(z.object({ id: uuid, file_path: z.string() })).length(1);
export const RobotNameSchema = z.string().trim().min(2).max(60);

export class RobotRpcError extends Error {
  readonly code: string;
  constructor(code: string) { super(code); this.code = code; this.name = "RobotRpcError"; }
}

export async function listTeamRobots(teamId: string): Promise<TeamRobot[]> {
  const { data, error } = await getSupabaseBrowserClient().rpc("team_robots", { p_team: teamId });
  if (error) throw new RobotRpcError(error.code ?? "");
  const p = z.array(TeamRobotRow).safeParse(data);
  if (!p.success) throw new RobotRpcError("schema");
  return p.data;
}

export type RobotSettings = { units: ModelUnits; up: "y" | "z"; rotationDeg: number };

/** Registers the robot (0011 checks membership and limits), then uploads the file to the returned path with progress. */
export async function uploadTeamRobot(teamId: string, name: string, format: MeshFormat, file: Blob, s: RobotSettings, onProgress: (f: number) => void): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new RobotRpcError("tooBig");
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("register_team_robot", {
    p_team: teamId, p_name: name, p_format: format, p_units: s.units, p_up_axis: s.up, p_rotation: s.rotationDeg, p_size: file.size,
  });
  if (error) throw new RobotRpcError(error.code ?? "");
  const reg = Registered.safeParse(data);
  if (!reg.success) throw new RobotRpcError("schema");
  const { id, file_path } = reg.data[0]!;
  const { data: session } = await supabase.auth.getSession();
  const token = session.session?.access_token;
  if (!token) throw new RobotRpcError("28000");
  const { url, anon } = supabasePublicConfig();
  try {
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${url}/storage/v1/object/${ROBOT_BUCKET}/${file_path}`);
      xhr.setRequestHeader("Authorization", `Bearer ${token}`);
      xhr.setRequestHeader("apikey", anon);
      xhr.setRequestHeader("Content-Type", CONTENT_TYPE[format]);
      xhr.setRequestHeader("x-upsert", "false");
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new RobotRpcError(`upload ${xhr.status}`)));
      xhr.onerror = () => reject(new RobotRpcError("network"));
      xhr.send(file);
    });
  } catch (e) {
    await supabase.rpc("delete_team_robot", { p_id: id });
    throw e;
  }
  onProgress(1);
  return id;
}

/** Removes the file through the Storage API, then the row. */
export async function deleteTeamRobot(robot: TeamRobot): Promise<void> {
  const supabase = getSupabaseBrowserClient();
  if (robot.uploaded) {
    const { error } = await supabase.storage.from(ROBOT_BUCKET).remove([robot.file_path]);
    if (error) throw new RobotRpcError("storage");
  }
  const { error } = await supabase.rpc("delete_team_robot", { p_id: robot.id });
  if (error) throw new RobotRpcError(error.code ?? "");
}

/** Downloads a robot through a signed URL that expires after a minute. */
export async function downloadTeamRobot(robot: TeamRobot): Promise<ArrayBuffer> {
  const { data, error } = await getSupabaseBrowserClient().storage.from(ROBOT_BUCKET).createSignedUrl(robot.file_path, 60);
  if (error || !data?.signedUrl) throw new RobotRpcError("storage");
  const res = await fetch(data.signedUrl, { credentials: "omit" });
  if (!res.ok) throw new RobotRpcError(`download ${res.status}`);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_FILE_BYTES) throw new RobotRpcError("tooBig");
  return buf;
}

/** Robot rows of every team the maker is in, for the simulator picker. */
export async function myTeamRobots(): Promise<{ team: string; robots: TeamRobot[] }[]> {
  const { data, error } = await getSupabaseBrowserClient().rpc("my_teams");
  if (error) throw new RobotRpcError(error.code ?? "");
  const teams = z.array(z.object({ id: uuid, name: z.string() }).passthrough()).safeParse(data);
  if (!teams.success) throw new RobotRpcError("schema");
  const out: { team: string; robots: TeamRobot[] }[] = [];
  for (const tm of teams.data) out.push({ team: tm.name, robots: (await listTeamRobots(tm.id)).filter((r) => r.uploaded) });
  return out;
}

/** Finds one robot by id among the maker teams (for ?teamRobot=<id>). */
export async function findTeamRobot(id: string): Promise<TeamRobot | null> {
  if (!uuid.safeParse(id).success) return null;
  const { data, error } = await getSupabaseBrowserClient().from("team_robots").select("team_id").eq("id", id).maybeSingle();
  if (error || !data) return null;
  const team = uuid.safeParse((data as { team_id?: unknown }).team_id);
  if (!team.success) return null;
  return (await listTeamRobots(team.data)).find((r) => r.id === id && r.uploaded) ?? null;
}
