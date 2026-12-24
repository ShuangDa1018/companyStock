/** 未登录时解锁按钮下面那行“🎁 新用户注册送 1 天会员”；没有文字就不渲染 */
export function GiftNote({ text, className = '' }: { text?: string; className?: string }) {
  if (!text) return null
  return (
    <span className={`inline-flex items-center gap-1 rounded-full bg-warning/12 px-2.5 py-0.5 text-[11px] font-medium text-warning ${className}`}>
      <span aria-hidden>🎁</span>
      {text}
    </span>
  )
}
