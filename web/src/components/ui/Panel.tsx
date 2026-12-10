import type { ReactNode } from 'react'

/** 带编号标题的数据面板，用于公司页各段落。 */
export function Panel({
  id,
  index,
  title,
  aside,
  children,
}: {
  id?: string
  index?: string
  title: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="panel scroll-mt-[calc(var(--header-h)+var(--subnav-h)+12px)] p-4 sm:p-5">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          {index ? <span className="num text-xs text-accent">{index}</span> : null}
          <h2 className="m-0 text-lg font-semibold tracking-tight">{title}</h2>
        </div>
        {aside}
      </header>
      {children}
    </section>
  )
}
