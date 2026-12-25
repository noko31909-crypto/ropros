import "server-only";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StudentKeySchema, StudentViewSchema, type StudentView } from "@/lib/classes/schemas";

/** The student key lives in this cookie: out of reach of page scripts, and sent only to the class API. */
const NAME = "ropros_class";
const OPTIONS = { path: "/api/class", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" } as const;
const MAX_AGE = 60 * 60 * 24 * 300; // one school year

export const classJson = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function studentKey(): Promise<string | null> {
  const key = StudentKeySchema.safeParse((await cookies()).get(NAME)?.value);
  return key.success ? key.data : null;
}
export const setStudentKey = (res: NextResponse, key: string) => { res.cookies.set(NAME, key, { ...OPTIONS, maxAge: MAX_AGE }); return res; };
export const clearStudentKey = (res: NextResponse) => { res.cookies.set(NAME, "", { ...OPTIONS, maxAge: 0 }); return res; };

/** The class of a key: null when the key is wrong, was replaced or the class is gone. Throws when the database fails. */
export async function studentView(key: string): Promise<StudentView | null> {
  const { data, error } = await (await createSupabaseServerClient()).rpc("class_me", { p_key: key });
  if (error) throw new Error(`class_me failed: ${error.code}`);
  return data === null ? null : StudentViewSchema.parse(data);
}
