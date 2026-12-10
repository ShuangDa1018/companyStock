import { Button, Card } from '@heroui/react'
import { Component, type ReactNode } from 'react'
import { t } from '../../lib/i18n'

type State = { error: Error | null }

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <Card className="mx-auto mt-16 max-w-md">
        <Card.Header>
          <Card.Title>{t('layout.errorBoundary.somethingWentWrong')}</Card.Title>
          <Card.Description>{this.state.error.message || t('layout.errorBoundary.renderFailed')}</Card.Description>
        </Card.Header>
        <Card.Footer>
          <Button onPress={() => window.location.reload()}>{t('layout.errorBoundary.reload')}</Button>
        </Card.Footer>
      </Card>
    )
  }
}
