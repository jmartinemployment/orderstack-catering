import { businessHeader } from "@/lib/active-business";
import { cookies } from "next/headers";
import { oauthConfig } from "@/lib/env";
import { sampleDocument } from "@/lib/sample-book";
import { sampleOn } from "@/lib/sample-mode";
import { readSession } from "@/lib/session";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response("That document does not exist.", { status: 404 });
  const session = await readSession(await cookies());
  if (!session) return new Response("Sign in.", { status: 401 });
  if (await sampleOn()) {
    const paper = sampleDocument(id);
    if (!paper) return new Response("That document does not exist.", { status: 404 });
    return new Response(demoPdf(paper.title), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline; filename=\"demo.pdf\"",
      },
    });
  }
  const response = await fetch(new URL(`/api/catering/documents/${id}`, `${oauthConfig.geekApiUrl}/`), {
    headers: { Authorization: `Bearer ${session.accessToken}`, Accept: "application/pdf", ...(await businessHeader(session.accessToken)) },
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

function demoPdf(title: string): string {
  const text = title.replace(/[^\x20-\x7e]/g, " ").replace(/[()\\]/g, " ").slice(0, 90);
  const stream = `BT /F1 16 Tf 72 720 Td (${text}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (const object of objects) {
    offsets.push(body.length);
    body += object;
  }
  const xref = body.length;
  body += `xref\n0 6\n0000000000 65535 f \n`;
  for (const offset of offsets.slice(1)) body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  body += `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return body;
}
