import { termEn } from '../../lib/glossary'
import { isEn } from '../../lib/i18n'

/** 中文指标名 + 小号英文缩写，如「市盈率 PE」。英文模式下标签本身就是英文，不再重复缩写。 */
export function Term({ label, en = termEn(label) }: { label: string; en?: string }) {
  return (
    <>
      {label}
      {en && !isEn() ? <span className="ml-1.5 font-mono text-[10px] text-muted opacity-70">{en}</span> : null}
    </>
  )
}
