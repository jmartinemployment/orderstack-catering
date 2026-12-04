import { cookies } from "next/headers";
import { oauthConfig } from "@/lib/env";
import { readSession } from "@/lib/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("That document does not exist.", { status: 404 });
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (session.demo) return new Response("The demo book has no papers.", { status: 404 });
  const response = await fetch(new URL(`/api/catering/documents/${id}`, `${oauthConfig.geekApiUrl}/`), {
    headers: { Authorization: `Bearer ${session.accessToken}`, Accept: "application/pdf" },
    cache: "no-store",
  });
  if (!response.ok) return new Response((await response.text()).slice(0, 300), { status: response.status });
  return new Response(await response.arrayBuffer(), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": response.headers.get("content-disposition") ?? "attachment",
    },
  });
}
