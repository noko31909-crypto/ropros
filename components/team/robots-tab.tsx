"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { Box, Play, RotateCw, Trash2, Upload } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { buttonClass } from "@/components/ui/button";
import { teamMessages } from "@/lib/i18n/messages/team";
import { fillMsg, robotMessages } from "@/lib/i18n/messages/robots";
import { MeshImportError, importMeshFile, type MeshFormat } from "@/lib/ftc/sim/mesh-import";
import type { ModelUnits } from "@/lib/ftc/sim/robot-model";
import { RobotNameSchema, RobotRpcError, deleteTeamRobot, listTeamRobots, uploadTeamRobot, type TeamRobot } from "@/lib/team/robots";
import type { MyTeam } from "@/lib/team/schemas";

const field = "mt-1 h-11 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
const card = "rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6";

/** Team Hub tab: robot CAD files the team shares for the simulator (0011). */
export function RobotsTab({ team }: { team: MyTeam }) {
  const t = useMessages(robotMessages);
  const tt = useMessages(teamMessages);
  const toast = useToast();
  const ids = { name: useId(), file: useId(), units: useId(), up: useId() };
  const [robots, setRobots] = useState<TeamRobot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [file, setFile] = useState<{ file: File; format: MeshFormat } | null>(null);
  const [units, setUnits] = useState<ModelUnits>("mm");
  const [up, setUp] = useState<"y" | "z">("z");
  const [rotation, setRotation] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setRobots(await listTeamRobots(team.id)); setFailed(false); } catch { setFailed(true); }
  }, [team.id]);
  useEffect(() => { void load(); }, [load]);

  const rpcText = (e: unknown) => {
    if (e instanceof MeshImportError) return t.errors[e.code];
    const code = e instanceof RobotRpcError ? e.code : "";
    return code === "54000" ? tt.error.limit : code === "42501" ? tt.error.forbidden : code === "tooBig" ? t.errors.tooBig : code === "network" ? t.errors.network : tt.error.generic;
  };

  // The file is checked in the browser first: it must parse, and the size suggests the units.
  const choose = async (f: File | undefined) => {
    setFile(null); setError(null);
    if (!f) return;
    try {
      setBusy(t.checking);
      const imp = await importMeshFile(f.name, await f.arrayBuffer(), (p) => setBusy(fillMsg(t.simplifying, [Math.round(p * 100)])));
      setFile({ file: f, format: imp.format }); setUnits(imp.units);
      if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, "").slice(0, 60));
    } catch (e) { setError(rpcText(e)); }
    setBusy(null);
  };

  const parsedName = RobotNameSchema.safeParse(name);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || !parsedName.success || busy) return;
    setError(null);
    try {
      await uploadTeamRobot(team.id, parsedName.data, file.format, file.file, { units, up, rotationDeg: rotation }, (p) => setBusy(fillMsg(t.uploading, [Math.round(p * 100)])));
      toast(t.uploaded); setFile(null); setName("");
    } catch (err) { setError(rpcText(err)); }
    setBusy(null);
    await load();
  };

  const remove = async (r: TeamRobot) => {
    if (!window.confirm(t.delConfirm)) return;
    try { await deleteTeamRobot(r); toast(t.deleted); } catch (e) { toast(rpcText(e)); }
    await load();
  };

  const canDelete = (r: TeamRobot) => r.mine || team.role === "coach" || team.role === "captain";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <form onSubmit={submit} className={clsx(card, "space-y-4")} noValidate>
        <h3 className="flex items-center gap-2 text-lg font-semibold text-fg"><Box className="h-5 w-5 text-accent" aria-hidden />{tt.tabs.robots}</h3>
        <p className="text-sm text-fg-muted">{t.tabLead}</p>
        <div>
          <label htmlFor={ids.file} className="text-sm text-fg-muted">{t.file}</label>
          <input id={ids.file} type="file" accept=".stl,.obj,.glb,model/stl,model/obj,model/gltf-binary" disabled={!!busy}
            onChange={(e) => void choose(e.target.files?.[0])} className="mt-1 block w-full text-sm text-fg-muted file:mr-3 file:rounded-full file:border-0 file:bg-ink-700 file:px-4 file:py-2 file:text-fg" />
        </div>
        <div>
          <label htmlFor={ids.name} className="text-sm text-fg-muted">{t.name}</label>
          <input id={ids.name} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={field} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor={ids.units} className="text-sm text-fg-muted">{t.units}</label>
            <select id={ids.units} value={units} onChange={(e) => setUnits(e.target.value as ModelUnits)} className={field}>
              {(["mm", "in", "m"] as const).map((u) => <option key={u} value={u}>{t.unitNames[u]}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={ids.up} className="text-sm text-fg-muted">{t.up}</label>
            <select id={ids.up} value={up} onChange={(e) => setUp(e.target.value as "y" | "z")} className={field}>
              <option value="z">{t.upZ}</option><option value="y">{t.upY}</option>
            </select>
          </div>
          <div>
            <span className="text-sm text-fg-muted">{t.rotation}: {rotation}°</span>
            <button type="button" onClick={() => setRotation((rotation + 90) % 360)} className={clsx(buttonClass("secondary", "sm"), "mt-1 h-11 w-full")}><RotateCw aria-hidden />{t.rotate}</button>
          </div>
        </div>
        <button type="submit" disabled={!file || !parsedName.success || !!busy} className={buttonClass("primary")}><Upload aria-hidden />{t.upload}</button>
        <p role="status" aria-live="polite" className="text-sm text-fg-muted">{busy ?? ""}</p>
        {error && <p role="alert" className="text-sm text-accent">{error}</p>}
        <p className="text-xs text-fg-subtle">{t.limit} {t.tabPrivacy}</p>
      </form>

      <div className={card}>
        {failed && <p className="text-accent">{tt.error.generic}</p>}
        {robots && robots.length === 0 && <p className="text-sm text-fg-muted">{t.empty}</p>}
        <ul className="space-y-3">
          {robots?.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-ink-900 p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg">{r.name}</p>
                <p className="font-mono text-xs text-fg-subtle">
                  {r.format.toUpperCase()} · {(r.size_bytes / 1048576).toFixed(1)} MB · {r.units} · {r.up_axis.toUpperCase()}↑ · {r.rotation_deg}°{r.uploader ? ` · ${fillMsg(t.by, [r.uploader])}` : ""}
                </p>
                {!r.uploaded && <p className="text-xs text-accent">{t.pending}</p>}
              </div>
              <div className="flex gap-2">
                {r.uploaded && <Link href={`/ftc/simulator?teamRobot=${r.id}`} className={buttonClass("secondary", "sm")}><Play aria-hidden />{t.open}</Link>}
                {canDelete(r) && <button type="button" onClick={() => void remove(r)} className={buttonClass("ghost", "sm")}><Trash2 aria-hidden />{t.del}</button>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
