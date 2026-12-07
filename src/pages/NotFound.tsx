import { Button, Card } from '@heroui/react'
import { useNavigate } from 'react-router-dom'
import { useDocumentTitle } from '../hooks/misc'

export default function NotFound() {
  const navigate = useNavigate()
  useDocumentTitle('没有这个页面')
  return (
    <Card className="mx-auto mt-16 max-w-md">
      <Card.Header>
        <p className="num m-0 text-4xl font-semibold text-accent">404</p>
        <Card.Title className="mt-2">没有这个页面</Card.Title>
        <Card.Description>链接可能写错了，或者页面已经移走。</Card.Description>
      </Card.Header>
      <Card.Footer>
        <Button onPress={() => navigate('/')}>回到首页</Button>
      </Card.Footer>
    </Card>
  )
}
