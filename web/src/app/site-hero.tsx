import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { crumbSteps } from "@/app/site-crumbs";

const heading = "font-black font-[var(--font-sora)] leading-[0.95] text-white shadow-text";

function Crumbs({ path }: { path: string }) {
  const steps = crumbSteps(path);
  if (!steps) return null;
  return (
    <div className="col-span-full w-full self-start pt-4">
      <nav aria-label="breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs font-normal text-white">
          {steps.map((step, index) => {
            const last = index === steps.length - 1;
            return (
              <Fragment key={index}>
                <li className="inline-flex items-center">
                  {step.linked ? (
                    <Link href={step.href} className="font-normal text-white no-underline hover:text-[#C83803]">
                      {step.name}
                    </Link>
                  ) : (
                    <span className="font-normal text-white">{step.name}</span>
                  )}
                </li>
                {last ? null : (
                  <li role="presentation" aria-hidden="true" className="inline-flex items-center text-white">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="size-3.5">
                      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </li>
                )}
              </Fragment>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

export function SiteHero({
  path,
  title,
  summary,
  action,
}: {
  path: string;
  title: string;
  summary: string;
  action?: ReactNode;
}) {
  return (
    <>
      <header className="min-h-screen w-full bg-[#0B162A] lg:hidden">
        <div className="container min-h-screen">
          <div className="grid min-h-screen grid-cols-1 grid-rows-[auto_1fr] place-items-center">
            <Crumbs path={path} />
            <div className="col-span-full">
              <h1 className={`${heading} text-[9vw] sm:text-6xl md:text-7xl`}>{title}</h1>
              <p className="pt-3 text-xl text-white shadow-text">{summary}</p>
              {action ? <div className="pt-6">{action}</div> : null}
            </div>
          </div>
        </div>
      </header>
      <header className="hidden min-h-screen bg-[#0B162A] lg:block">
        <div className="container min-h-screen">
          <div className="grid min-h-screen grid-cols-12 grid-rows-[auto_1fr] place-items-center gap-x-4">
            <Crumbs path={path} />
            <div className="col-span-7">
              <h1 className={`${heading} text-[4rem]`}>{title}</h1>
              <p className="pt-3 text-2xl text-white shadow-text">{summary}</p>
              {action ? <div className="pt-8">{action}</div> : null}
            </div>
            <div className="col-span-5" />
          </div>
        </div>
      </header>
    </>
  );
}
