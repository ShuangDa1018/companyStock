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
        这不是预测股价的模型。它把公开行情和财务指标拆成六件事，每件事打 0 到 100
        分，再按权重合成。缺数据的项目直接拿掉，剩下的权重按比例重分。能打分的项目少于三项时，不给总分。
      </p>

      <ol className="m-0 mt-8 grid list-none gap-3 p-0 sm:grid-cols-2">
        {FACTORS.map((factor, index) => (
          <li key={factor.id}>
            <Card className="h-full">
              <Card.Header className="flex flex-row items-baseline gap-3">
                <span className="num text-xs text-accent">0{index + 1}</span>
                <Card.Title className="text-lg">{factor.name}</Card.Title>
                <b className="num ml-auto text-sm font-medium text-muted">{Math.round(factor.weight * 100)}%</b>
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
          现价、涨跌和市值来自行情快照。日线、公司介绍、财务报表来自公开披露页面。A
          股的评级、目标价和每股收益预测来自东方财富研报汇总，美股来自 Nasdaq（Zacks
          汇总，每股收益是调整后口径，和财报里的利润口径不完全一样）。港股暂时拿不到一致预期，预期这项不进分数，页面上也不显示这一段。A
          股另外列出最近几次分红方案和除息日。A
          股的“有哪些产品”和经营数据（产量、销量、产能、市占率等）是公司在定期报告里披露的原值，取自同花顺
          F10，每项只列最新一期，不做推算。
        </p>
        <p className="m-0">
          季报、中报里的净资产收益率和总资产收益率是年初至今的累计数，评分前先按月份年化，否则一季报的公司会被系统性低估。美股取最新一期累计财报，不再只看上一个财年年报。
        </p>
        <p className="m-0">
          “对手与位置”里的同行按细分行业取，再按总市值排序：A 股和港股用东方财富行业板块，美股用 Nasdaq
          的行业分类（东方财富的美股板块只有“信息技术”这种大类）。数据源只覆盖沪深、港股和美股，三星这类只在韩国等其他市场上市的公司不在其中。
        </p>
        <p className="m-0">报价可能延迟。财务数字用的是来源给出的最新报告，不一定是你今天刚看到的公告。</p>
      </div>

      <Button className="mt-8" variant="secondary" onPress={() => navigate('/')}>
        回去搜一家公司
      </Button>
    </article>
  )
}
