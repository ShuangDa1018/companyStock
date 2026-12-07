import { Button, Card, Chip, Table } from '@heroui/react'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'
import { FACTORS, VERDICT_BANDS } from '../lib/score'

export default function Method() {
  const navigate = useNavigate()
  useDocumentTitle('评分规则')

  return (
    <article className="mx-auto max-w-3xl pt-2">
      <Chip size="sm" variant="soft" color="accent" className="mb-3">
        方法
      </Chip>
      <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">买入评分是怎么来的</h1>
      <p className="mt-3 max-w-2xl text-base text-muted">
        这不是预测股价的模型。它把公开行情和财务指标拆成六件事，每件事打 0 到 100 分，再按权重合成。缺数据的项目直接拿掉，剩下的权重按比例重分。能打分的项目少于三项时，不给总分。
      </p>

      <ol className="m-0 mt-8 grid list-none gap-3 p-0 sm:grid-cols-2">
        {FACTORS.map((factor, index) => (
          <li key={factor.id}>
            <Card className="h-full">
              <Card.Header className="flex flex-row items-baseline gap-3">
                <span className="num text-xs text-accent">0{index + 1}</span>
                <Card.Title className="text-lg">{factor.name}</Card.Title>
                <b className="num ml-auto text-sm font-medium text-muted">
                  {Math.round(factor.weight * 100)}%
                </b>
              </Card.Header>
              <Card.Content className="space-y-1 text-sm text-muted">
                <p className="m-0 text-foreground">{factor.question}</p>
                <p className="m-0">{factor.how}</p>
              </Card.Content>
            </Card>
          </li>
        ))}
      </ol>

      <h2 className="mt-10 mb-3 text-xl font-semibold">结论怎么落</h2>
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label="评分结论区间" className="w-full">
            <Table.Header>
              <Table.Column isRowHeader>结论</Table.Column>
              <Table.Column>分数</Table.Column>
              <Table.Column>含义</Table.Column>
            </Table.Header>
            <Table.Body>
              {VERDICT_BANDS.map((band) => (
                <Table.Row key={band.label}>
                  <Table.Cell>{band.label}</Table.Cell>
                  <Table.Cell className="num">{band.range}</Table.Cell>
                  <Table.Cell>{band.text}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>

      <h2 className="mt-10 mb-3 text-xl font-semibold">数据从哪来</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p className="m-0">
          现价、涨跌和市值来自行情快照。日线、公司介绍、财务报表来自公开披露页面。A 股若有机构覆盖，会一并放上评级和目标价区间。港股和美股如果没有一致预期，预期这项就不进分数。
        </p>
        <p className="m-0">报价可能延迟。财务数字用的是来源给出的最新报告，不一定是你今天刚看到的公告。</p>
      </div>

      <Button className="mt-8" variant="secondary" onPress={() => navigate('/')}>
        回去搜一家公司
      </Button>
    </article>
  )
}
