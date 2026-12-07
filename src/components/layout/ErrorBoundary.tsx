import { Button, Card } from '@heroui/react'
import { Component, type ReactNode } from 'react'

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
          <Card.Title>页面出了点问题</Card.Title>
          <Card.Description>{this.state.error.message || '渲染失败'}</Card.Description>
        </Card.Header>
        <Card.Footer>
          <Button onPress={() => window.location.reload()}>重新加载</Button>
        </Card.Footer>
      </Card>
    )
  }
}
