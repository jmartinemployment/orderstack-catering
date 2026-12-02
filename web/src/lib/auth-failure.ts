import { NextResponse } from "next/server";

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A failed sign-in is shown. It is never turned into a redirect that looks like it worked. */
export function authFailurePage(title: string, detail: unknown, status: number, retryHref = "/api/auth/login"): NextResponse {
  const message = detail instanceof Error ? detail.message || detail.name : String(detail);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;max-width:40rem;line-height:1.5}a{color:inherit}</style>
</head><body><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><p><a href="${escapeHtml(retryHref)}">Try signing in again</a></p></body></html>`;
  return new NextResponse(html, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
