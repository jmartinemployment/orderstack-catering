import { proposalPdf } from "@/lib/catering-public";

const TOKEN = /^[A-Za-z0-9_-]{43}$/;
const ID = /^[0-9a-f-]{36}$/i;

/** Download PDF (Sprint 6.5): the option's proposal, or its acceptance copy once accepted, for this guest host only. */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const version = new URL(request.url).searchParams.get("version") ?? "";
  if (!TOKEN.test(token) || !ID.test(version)) return new Response("That PDF does not exist.", { status: 404 });
  const upstream = await proposalPdf(token, version);
  if (!upstream.ok) return new Response(upstream.status === 404 ? "That PDF does not exist." : "The PDF is not ready. Try again in a moment.",
    { status: upstream.status === 404 ? 404 : 503 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": upstream.headers.get("content-disposition") ?? "attachment; filename=proposal.pdf",
      "Cache-Control": "private, no-store",
    },
  });
}
