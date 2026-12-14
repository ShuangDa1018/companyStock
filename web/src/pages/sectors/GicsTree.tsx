import { Link } from 'react-router-dom'
import { type GicsNode, gicsPath, REPS } from '../../lib/gics'
import { pick } from '../../lib/stocks'
import { Code, TickerList } from './parts'

const ROW: Record<number, string> = {
  2: 'text-[15px] font-semibold',
  3: 'text-sm font-medium',
  4: 'text-sm',
}

/**
 * 分类树：行业组 → 行业 → 子行业，逐级缩进；子行业行尾列出代表公司代码。
 * nodes 是同一级的一组节点（通常是某个节点的 children）。
 */
export function GicsTree({ nodes }: { nodes: GicsNode[] }) {
  return (
    <ul className="m-0 list-none space-y-1 p-0">
      {nodes.map((node) => (
        <li key={node.code}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 py-0.5">
            <Code code={node.code} className="w-[4.5rem] shrink-0" />
            <Link to={gicsPath(node)} className={`text-foreground no-underline hover:text-accent ${ROW[node.level]}`}>
              {pick(node.name)}
            </Link>
            {node.level === 4 ? <TickerList secids={REPS[node.code] ?? []} /> : null}
          </div>
          {node.children.length ? (
            <div className="ml-[1.1rem] border-l border-separator pl-3">
              <GicsTree nodes={node.children} />
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
