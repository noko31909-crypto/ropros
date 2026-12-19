/** The imported robot, kept per device in IndexedDB so it loads again. Every call swallows storage errors. */
import type { Mesh, RGB } from "./render3d.ts";
import type { ModelUnits } from "./robot-model.ts";

export type StoredRobot = {
  label: string; units: ModelUnits; up: "y" | "z"; rotationDeg: number;
  positions: Float32Array; indices: Uint32Array; colors?: RGB[]; color: RGB;
};
const DB = "ropros-sim", STORE = "robot", KEY = "current";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  try {
    const db = await open();
    return await new Promise<T | undefined>((resolve) => {
      const t = db.transaction(STORE, mode);
      const r = fn(t.objectStore(STORE));
      r.onsuccess = () => resolve(r.result as T);
      r.onerror = () => resolve(undefined);
      t.oncomplete = () => db.close();
    });
  } catch { return undefined; }
}

export const toStored = (label: string, mesh: Mesh, s: { units: ModelUnits; up: "y" | "z"; rotationDeg: number }): StoredRobot => ({
  label, ...s, positions: Float32Array.from(mesh.positions), indices: Uint32Array.from(mesh.indices), colors: mesh.colors, color: mesh.color,
});
export const saveRobot = (r: StoredRobot) => tx<void>("readwrite", (s) => s.put(r, KEY));
export const clearRobot = () => tx<void>("readwrite", (s) => s.delete(KEY));

export async function loadRobot(): Promise<StoredRobot | null> {
  const r = await tx<StoredRobot>("readonly", (s) => s.get(KEY));
  if (!r || !(r.positions instanceof Float32Array) || !(r.indices instanceof Uint32Array) || typeof r.label !== "string") return null;
  if (!["mm", "in", "m"].includes(r.units) || !["y", "z"].includes(r.up) || ![0, 90, 180, 270].includes(r.rotationDeg)) return null;
  for (let i = 0; i < r.indices.length; i++) if (r.indices[i]! * 3 + 2 >= r.positions.length) return null;
  return r;
}
