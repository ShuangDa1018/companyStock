import { Button } from '@heroui/react'
import { useState } from 'react'

/** 长段落默认折叠。 */
export function Paragraph({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 360
  return (
    <div className="my-2 max-w-[72ch]">
      <p className={`m-0 text-sm leading-relaxed text-foreground/90 ${long && !open ? 'line-clamp-5' : ''}`}>{text}</p>
      {long ? (
        <Button size="sm" variant="ghost" className="mt-1 h-7 px-2 text-link" onPress={() => setOpen((value) => !value)}>
          {open ? '收起' : '展开全文'}
        </Button>
      ) : null}
    </div>
  )
}
