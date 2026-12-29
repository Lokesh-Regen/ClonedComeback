/** File-backed rooms for Rewind 90 and Best XI, for playing without cloud secrets. One file per mode. */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

type Row<T> = { state: T; updated_at: string };

export function localRoomStore<T extends { code: string }>(name: string) {
  type Rows = Record<string, Row<T>>;
  const file = () => join(process.cwd(), ".data", `local-${name}.json`);
  function load(): Rows {
    if (!existsSync(file())) return {};
    try {
      return JSON.parse(readFileSync(file(), "utf8")) as Rows;
    } catch {
      return {};
    }
  }

  function write(rows: Rows) {
    mkdirSync(dirname(file()), { recursive: true });
    // Write beside it and swap, so a reader never sees half a file.
    writeFileSync(`${file()}.tmp`, JSON.stringify(rows), "utf8");
    renameSync(`${file()}.tmp`, file());
  }

  const stamp = (after = 0) => new Date(Math.max(Date.now(), after + 1)).toISOString();

  return {
    async read(code: string): Promise<Row<T> | null> {
      return load()[code] ?? null;
    },
    async create(room: T) {
      const rows = load();
      if (rows[room.code]) return false;
      const old = Date.now() - 2 * 86_400_000;
      for (const [code, row] of Object.entries(rows))
        if (Date.parse(row.updated_at) < old) delete rows[code];
      rows[room.code] = { state: room, updated_at: stamp() };
      write(rows);
      return true;
    },
    async save(room: T, was: string) {
      const rows = load();
      if (rows[room.code]?.updated_at !== was) return false;
      rows[room.code] = { state: room, updated_at: stamp(Date.parse(was)) };
      write(rows);
      return true;
    },
  };
}
