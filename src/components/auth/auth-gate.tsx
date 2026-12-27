import type * as React from "react"
import { AlertCircleIcon, LogInIcon } from "lucide-react"
import { AppSplashScreen } from "@/components/shell/app-splash-screen"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/lib/auth/auth-context"
import { getCurrentReturnTo } from "@/lib/auth/oidc-helpers"

interface AuthStatusCardProps {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel: string
  onAction: () => void
}

function AuthStatusCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: Readonly<AuthStatusCardProps>) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-background p-6 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-muted text-foreground">
            {icon}
          </div>
          <CardTitle className="text-lg">{title}</CardTitle>
          <CardDescription className="break-words">{description}</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button onClick={onAction} className="w-full">
            <LogInIcon />
            <span>{actionLabel}</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export function AuthGate({ children }: Readonly<{ children: React.ReactNode }>) {
  const { status, error, signIn } = useAuth()

  if (status === "authenticated") {
    return <>{children}</>
  }

  if (status === "loading" || status === "redirecting") {
    return (
      <AppSplashScreen
        visible
        progress={status === "loading" ? 35 : 70}
        statusText={
          status === "loading"
            ? "Verifying session..."
            : "Redirecting to sign in..."
        }
      />
    )
  }

  return (
    <AuthStatusCard
      icon={<AlertCircleIcon className="size-6 text-destructive" />}
      title="Authentication failed"
      description={
        error ??
        "Unable to sign in with the identity provider. Please try again."
      }
      actionLabel="Try signing in again"
      onAction={() => void signIn({ returnTo: getCurrentReturnTo() })}
    />
  )
}
