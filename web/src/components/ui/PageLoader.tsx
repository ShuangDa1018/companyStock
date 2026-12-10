import { Spinner } from '@heroui/react'

export function PageLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 py-16">
      <Spinner size="lg" />
      {label ? <p className="m-0 text-sm text-muted">{label}</p> : null}
    </div>
  )
}
