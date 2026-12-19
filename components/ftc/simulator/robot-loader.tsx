"use client";

import { useCallback, useEffect, useId, useRef, useState, type DragEvent } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { Box, Check, Download, RotateCw, Undo2, Upload, Users, X } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { buttonClass } from "@/components/ui/button";
import { fillMsg, robotMessages } from "@/lib/i18n/messages/robots";
import { MeshImportError, importMeshFile, type ImportErrorCode, type MeshFormat } from "@/lib/ftc/sim/mesh-import";
import { prepareRobotModel, type ModelUnits, type RobotModel } from "@/lib/ftc/sim/robot-model";
import type { Mesh } from "@/lib/ftc/sim/render3d";
import { clearRobot, loadRobot, saveRobot, toStored } from "@/lib/ftc/sim/robot-store";
import { downloadTeamRobot, findTeamRobot, myTeamRobots, type TeamRobot } from "@/lib/team/robots";

type Settings = { units: ModelUnits; up: "y" | "z"; rotationDeg: number };
type Source = { label: string; mesh: Mesh; sourceTriangles: number; suggested: ModelUnits };
const IN = 0.0254;
const LIMIT_IN = 18;

const build = (mesh: Mesh, s: Settings): RobotModel => prepareRobotModel(mesh, { ...s, offset: [0, 0, 0] });
const inches = (m: number) => (m / IN).toFixed(1);

/** Loads a team or local CAD robot into the simulator. `apply(model)` swaps the body; null restores the default robot. */
export function RobotLoader({ apply }: { apply: (model: RobotModel | null) => void }) {
  const t = useMessages(robotMessages);
  const { userId } = useAuth();
  const ids = { file: useId(), units: useId(), up: useId(), status: useId() };
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [settings, setSettings] = useState<Settings>({ units: "mm", up: "z", rotationDeg: 0 });
  const [preview, setPreview] = useState<RobotModel | null>(null);
  const [active, setActive] = useState<{ label: string; model: RobotModel } | null>(null);
  const [drag, setDrag] = useState(false);
  const [team, setTeam] = useState<{ team: string; robots: TeamRobot[] }[] | null>(null);
  const [teamOpen, setTeamOpen] = useState(false);

  const fail = (e: unknown) => {
    const code: ImportErrorCode | "storage" | "network" = e instanceof MeshImportError ? e.code : e instanceof TypeError ? "network" : "storage";
    setError(t.errors[code]); setBusy(null);
  };

  const use = useCallback((label: string, mesh: Mesh, s: Settings) => {
    const model = build(mesh, s);
    setActive({ label, model }); setSource(null); setPreview(null); setError(null); setBusy(null);
    apply(model);
    void saveRobot(toStored(label, mesh, s));
  }, [apply]);

  // A robot saved on this device loads again, unless the page was opened for a team robot.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("teamRobot")) return;
    void loadRobot().then((r) => {
      if (!r) return;
      try {
        const model = build({ positions: r.positions, indices: r.indices, colors: r.colors, color: r.color }, r);
        setActive({ label: r.label, model }); apply(model);
      } catch { void clearRobot(); }
    });
  }, [apply]);

  const importBytes = async (label: string, bytes: ArrayBuffer, format?: MeshFormat) => {
    setBusy(t.reading); setError(null);
    await new Promise((r) => setTimeout(r, 0));
    return importMeshFile(label, bytes, (f) => setBusy(fillMsg(t.simplifying, [Math.round(f * 100)])), format);
  };

  const loadTeamRobot = useCallback(async (r: TeamRobot) => {
    try {
      setBusy(t.teamLoading); setError(null);
      const bytes = await downloadTeamRobot(r);
      const imp = await importBytes(`${r.name}.${r.format}`, bytes, r.format);
      use(r.name, imp.mesh, { units: r.units, up: r.up_axis, rotationDeg: r.rotation_deg });
    } catch (e) { fail(e); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [use, t]);

  // /ftc/simulator?teamRobot=<id> loads that team robot as soon as the maker is signed in.
  const linked = useRef(false);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("teamRobot");
    if (!id || !userId || linked.current) return;
    linked.current = true;
    void findTeamRobot(id).then((r) => (r ? loadTeamRobot(r) : setError(t.teamNotFound))).catch(() => setError(t.teamNotFound));
  }, [userId, loadTeamRobot, t.teamNotFound]);

  const pick = async (file: File) => {
    try {
      const imp = await importBytes(file.name, await file.arrayBuffer());
      const s = { units: imp.units, up: "z" as const, rotationDeg: 0 };
      const label = file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "robot";
      setSource({ label, mesh: imp.mesh, sourceTriangles: imp.sourceTriangles, suggested: imp.units });
      setSettings(s); setBusy(null);
    } catch (e) { fail(e); }
  };

  useEffect(() => {
    if (!source) return;
    try { const m = build(source.mesh, settings); setPreview(m); apply(m); } catch (e) { fail(e); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, settings]);

  const cancel = () => { setSource(null); setPreview(null); apply(active?.model ?? null); };
  const reset = () => { setActive(null); setSource(null); setPreview(null); apply(null); void clearRobot(); };
  const openTeam = async () => {
    setTeamOpen((o) => !o);
    if (team) return;
    try { setTeam(await myTeamRobots()); } catch { setTeam([]); }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); setDrag(false);
    const f = e.dataTransfer.files[0];
    if (f) void pick(f);
  };

  const shown = preview ?? active?.model ?? null;
  const w = shown ? shown.footprint.halfX * 2 : 0, d = shown ? shown.footprint.halfY * 2 : 0, h = shown?.footprint.height ?? 0;
  const tooLarge = shown ? Math.max(w, d, h) / IN > LIMIT_IN + 0.05 : false;
  const field = "h-10 w-full rounded-xl border border-line bg-ink-900 px-3 text-sm text-fg focus:border-accent focus:outline-none";

  return (
    <section aria-labelledby={`${ids.file}-h`} className="mt-4 rounded-[20px] border border-line bg-ink-850 p-4">
      <h3 id={`${ids.file}-h`} className="flex items-center gap-2 text-sm font-semibold text-fg"><Box className="h-4 w-4 text-accent" aria-hidden />{t.loadTitle}</h3>
      {active && !source && <p className="mt-2 text-sm text-signal">{fillMsg(t.using, [active.label])}</p>}

      {!source && (
        <div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={onDrop}
          className={clsx("mt-3 rounded-2xl border border-dashed p-3", drag ? "border-accent bg-accent-soft" : "border-line")}>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => input.current?.click()} disabled={!!busy} className={buttonClass("secondary", "sm")}><Upload aria-hidden />{t.load}</button>
            {userId && <button type="button" onClick={() => void openTeam()} aria-expanded={teamOpen} className={buttonClass("ghost", "sm")}><Users aria-hidden />{t.teamTitle}</button>}
            {active && <button type="button" onClick={reset} className={buttonClass("ghost", "sm")}><Undo2 aria-hidden />{t.reset}</button>}
            <span className="text-xs text-fg-subtle">{t.drop}</span>
          </div>
          <input ref={input} id={ids.file} type="file" accept=".stl,.obj,.glb,.step,.stp,model/stl,model/obj,model/gltf-binary" className="sr-only" tabIndex={-1}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void pick(f); }} />
          <p className="mt-2 text-xs text-fg-subtle">{t.formats} {t.local}</p>
        </div>
      )}

      {teamOpen && !source && (
        <div className="mt-3 rounded-2xl border border-line p-3">
          <p className="text-xs text-fg-subtle">{t.teamHint}</p>
          {team === null && <p className="mt-2 text-xs text-fg-muted">…</p>}
          {team && team.every((g) => g.robots.length === 0) && (
            <p className="mt-2 text-sm text-fg-muted">{t.teamNone} <Link href="/team-hub" className="text-accent underline-offset-2 hover:underline">{t.teamLink}</Link></p>
          )}
          {team?.filter((g) => g.robots.length > 0).map((g) => (
            <div key={g.team} className="mt-2">
              <p className="text-xs font-semibold text-fg-muted">{g.team}</p>
              <ul className="mt-1 space-y-1">
                {g.robots.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2 text-sm text-fg">
                    <span className="truncate">{r.name} <span className="font-mono text-xs text-fg-subtle">{r.format.toUpperCase()}</span></span>
                    <button type="button" disabled={!!busy} onClick={() => void loadTeamRobot(r)} className={buttonClass("secondary", "sm")}><Download aria-hidden />{t.teamLoad}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {source && preview && (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-fg-subtle">{t.preview}</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor={ids.units} className="block text-xs text-fg-muted">{t.units}</label>
              <select id={ids.units} value={settings.units} onChange={(e) => setSettings({ ...settings, units: e.target.value as ModelUnits })} className={`mt-1 ${field}`}>
                {(["mm", "in", "m"] as const).map((u) => <option key={u} value={u}>{t.unitNames[u]}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor={ids.up} className="block text-xs text-fg-muted">{t.up}</label>
              <select id={ids.up} value={settings.up} onChange={(e) => setSettings({ ...settings, up: e.target.value as "y" | "z" })} className={`mt-1 ${field}`}>
                <option value="z">{t.upZ}</option><option value="y">{t.upY}</option>
              </select>
            </div>
            <div>
              <span className="block text-xs text-fg-muted">{t.rotation}: {settings.rotationDeg}°</span>
              <button type="button" onClick={() => setSettings({ ...settings, rotationDeg: (settings.rotationDeg + 90) % 360 })} className={clsx(buttonClass("secondary", "sm"), "mt-1 w-full")}><RotateCw aria-hidden />{t.rotate}</button>
            </div>
          </div>
          <p className="text-xs text-fg-subtle">{fillMsg(t.unitsHint, [t.unitNames[source.suggested]])} {t.recentred}</p>
          <p className="text-xs text-fg-subtle">{fillMsg(t.triangles, [source.sourceTriangles.toLocaleString(), preview.triangles.toLocaleString()])}</p>
        </div>
      )}

      {shown && (
        <p className="mt-3 font-mono text-sm text-fg">{fillMsg(t.footprint, [inches(w), inches(d), inches(h)])}</p>
      )}
      {shown && tooLarge && <p role="note" className="mt-1 text-xs text-accent">{t.tooLarge}</p>}

      {source && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => use(source.label, source.mesh, settings)} className={buttonClass("primary", "sm")}><Check aria-hidden />{t.use}</button>
          <button type="button" onClick={cancel} className={buttonClass("ghost", "sm")}><X aria-hidden />{t.cancel}</button>
        </div>
      )}
      {(source || active) && <p className="mt-2 text-xs text-fg-subtle">{t.drivetrainNote}{active && !source ? ` ${t.saved}` : ""}</p>}
      <p id={ids.status} role="status" aria-live="polite" className="mt-2 text-xs text-fg-muted">{busy ?? ""}</p>
      {error && <p role="alert" className="mt-1 text-sm text-accent">{error}</p>}
    </section>
  );
}
