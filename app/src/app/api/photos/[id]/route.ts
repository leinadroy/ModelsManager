import fs from "node:fs/promises";
import path from "node:path";
import { getUser } from "@/lib/auth";
import { get, UPLOAD_DIR } from "@/lib/db";

const TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

export async function GET(_req: Request, ctx: RouteContext<"/api/photos/[id]">) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const photo = get<{ file_name: string }>("SELECT file_name FROM model_photos WHERE id = ?", Number(id));
  if (!photo) return new Response("Not found", { status: 404 });

  const fileName = path.basename(photo.file_name);
  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, fileName));
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": TYPES[path.extname(fileName)] ?? "application/octet-stream",
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
