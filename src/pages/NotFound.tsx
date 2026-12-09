import { Button, Card } from '@heroui/react'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'
import { t } from '../lib/i18n'

export default function NotFound() {
  const navigate = useNavigate()
  useDocumentTitle(t('notFound.pageNotFound'))
  return (
    <Card className="mx-auto mt-16 max-w-md">
      <Card.Header>
        <p className="num m-0 text-4xl font-semibold text-accent">404</p>
        <Card.Title className="mt-2">{t('notFound.pageNotFound')}</Card.Title>
        <Card.Description>
          {t('notFound.linkMayWrongOr')}
        </Card.Description>
      </Card.Header>
      <Card.Footer>
        <Button onPress={() => navigate('/')}>{t('notFound.backHome')}</Button>
      </Card.Footer>
    </Card>
  )
}
