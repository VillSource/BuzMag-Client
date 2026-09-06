import { tokenStore } from '@/features/auth/token-store'
import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ location }) => {
    const validToken = await tokenStore.ensureAccessToken()

    if (!validToken) {
      tokenStore.clear()
      throw redirect({
        to: '/login',
        search: {
          redirect: location.href,
        },
      })
    }
  },
  component: Outlet, 
})