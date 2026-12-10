import { Button, Card, Chip, Table } from '@heroui/react'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'
import { t } from '../lib/i18n'
import { FACTORS, VERDICT_BANDS } from '../lib/score'

export default function Method() {
  const navigate = useNavigate()
  useDocumentTitle(t('method.scoringRules'))

  return (
    <article className="mx-auto max-w-3xl pt-2">
      <Chip size="sm" variant="soft" color="accent" className="mb-3">
        {t('method.method')}
      </Chip>
      <h1 className="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">
        {t('method.howBuyScoreBuilt')}
      </h1>
      <p className="mt-3 max-w-2xl text-base text-muted">
        {t('method.notModelPredictsStock')}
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

      <h2 id="verdict" className="mt-10 mb-3 scroll-mt-[calc(var(--header-h)+12px)] text-xl font-semibold">
        {t('method.fromScoreVerdict')}
      </h2>
      <Table className="w-full">
        <Table.ScrollContainer>
          <Table.Content aria-label={t('method.verdictBands')} className="w-full">
            <Table.Header>
              <Table.Column isRowHeader>{t('method.verdict')}</Table.Column>
              <Table.Column>{t('method.score')}</Table.Column>
              <Table.Column>{t('method.meaning')}</Table.Column>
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

      <h2 className="mt-10 mb-3 text-xl font-semibold">
        {t('method.separateScalesUsChina')}
      </h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p className="m-0">
          {t('method.sixQuestionsTheirWeights')}
        </p>
        <p className="m-0">
          {t('method.profitabilityBalanceSheetRescaled')}
        </p>
        <p className="m-0">
          {t('method.operatingCashFlowNot')}
        </p>
      </div>

      <h2 className="mt-10 mb-3 text-xl font-semibold">{t('method.whereDataComesFrom')}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        {t('method.sources')
          .split('\n\n')
          .map((paragraph) => (
            <p key={paragraph} className="m-0">
              {paragraph}
            </p>
          ))}
      </div>

      <Button className="mt-8" variant="secondary" onPress={() => navigate('/')}>
        {t('method.lookUpCompany')}
      </Button>
    </article>
  )
}
