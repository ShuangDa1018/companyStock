import { termEn } from '../../lib/glossary'

/** 中文指标名 + 小号英文缩写，如「市盈率 PE」。 */
export function Term({ label, en = termEn(label) }: { label: string; en?: string }) {
  return (
    <>
      {label}
      {en ? <span className="ml-1.5 font-mono text-[10px] text-muted opacity-70">{en}</span> : null}
    </>
  )
}
