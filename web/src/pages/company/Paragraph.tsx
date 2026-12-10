import { Button } from '@heroui/react'
import { useState } from 'react'
import { isEn, t } from '../../lib/i18n'

/** 长段落默认折叠。 */
export function Paragraph({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  // 英文按字符计长度约是中文的 2.5 倍
  const long = text.length > (isEn() ? 900 : 360)
  return (
    <div className="my-2 max-w-[72ch]">
      <p className={`m-0 text-sm leading-relaxed text-foreground/90 ${long && !open ? 'line-clamp-5' : ''}`}>{text}</p>
      {long ? (
        <Button
          size="sm"
          variant="ghost"
          className="mt-1 h-7 px-2 text-link"
          onPress={() => setOpen((value) => !value)}
        >
          {open ? t('company.paragraph.less') : t('company.paragraph.readMore')}
        </Button>
      ) : null}
    </div>
  )
}
