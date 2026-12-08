import { Card } from '@/components/ui/card'

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return <Card className="text-sm text-muted">{label}</Card>
}

export function ErrorState({ message }: { message: string }) {
  return (
    <Card className="border-danger/40 bg-red-50 text-sm text-danger">{message}</Card>
  )
}

export function EmptyState({ message }: { message: string }) {
  return <Card className="text-sm text-muted">{message}</Card>
}

export function SuccessState({ message }: { message: string }) {
  return (
    <Card className="border-success/30 bg-emerald-50 text-sm text-success">{message}</Card>
  )
}
