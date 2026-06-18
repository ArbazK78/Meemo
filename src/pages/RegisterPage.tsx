import { RegisterForm } from '@/features/auth/RegisterForm'

export function RegisterPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
          <span className="text-primary-foreground text-base font-bold">M</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Meemo</h1>
        <p className="text-sm text-muted-foreground">GST & Profit Dashboard</p>
      </div>
      <RegisterForm />
    </div>
  )
}
