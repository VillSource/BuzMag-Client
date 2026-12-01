import * as React from "react"

export interface SplashState {
  mounted: boolean
  visible: boolean
  progress: number
  statusText: string
}

export function useSplashState(isReady: boolean): SplashState {
  const [state, setState] = React.useState<SplashState>({
    mounted: true,
    visible: true,
    progress: 24,
    statusText: "Initializing workspace...",
  })

  React.useEffect(() => {
    if (isReady) {
      const completeTimer = window.setTimeout(() => {
        setState((prev) =>
          prev.mounted
            ? {
                ...prev,
                progress: 100,
                statusText: "Workspace ready",
              }
            : prev
        )
      }, 0)

      const fadeTimer = window.setTimeout(() => {
        setState((prev) =>
          prev.mounted ? { ...prev, visible: false } : prev
        )
      }, 180)

      const unmountTimer = window.setTimeout(() => {
        setState((prev) =>
          prev.mounted ? { ...prev, mounted: false, visible: false } : prev
        )
      }, 500)

      return () => {
        window.clearTimeout(completeTimer)
        window.clearTimeout(fadeTimer)
        window.clearTimeout(unmountTimer)
      }
    }

    const step1 = window.setTimeout(() => {
      setState((prev) =>
        prev.progress < 56
          ? {
              ...prev,
              progress: 56,
              statusText: "Loading authorized modules...",
            }
          : prev
      )
    }, 160)

    const step2 = window.setTimeout(() => {
      setState((prev) =>
        prev.progress < 82
          ? {
              ...prev,
              progress: 82,
              statusText: "Preparing navigation shell...",
            }
          : prev
      )
    }, 360)

    return () => {
      window.clearTimeout(step1)
      window.clearTimeout(step2)
    }
  }, [isReady])

  return state
}

export interface NavigationLoadingState {
  isLoading: boolean
  barVisible: boolean
  progress: number
}

export function useNavigationLoading(
  pathname: string,
  isBusy: boolean
): NavigationLoadingState {
  const [state, setState] = React.useState<NavigationLoadingState>({
    isLoading: false,
    barVisible: false,
    progress: 0,
  })
  const prevPathnameRef = React.useRef(pathname)

  React.useEffect(() => {
    const pathChanged = prevPathnameRef.current !== pathname
    prevPathnameRef.current = pathname

    if (!isBusy && !pathChanged) {
      const completeTimer = window.setTimeout(() => {
        setState((prev) =>
          prev.barVisible
            ? { isLoading: false, barVisible: true, progress: 100 }
            : prev
        )
      }, 0)

      const hideTimer = window.setTimeout(() => {
        setState((prev) =>
          prev.barVisible
            ? { isLoading: false, barVisible: false, progress: 0 }
            : prev
        )
      }, 220)

      return () => {
        window.clearTimeout(completeTimer)
        window.clearTimeout(hideTimer)
      }
    }

    const startTimer = window.setTimeout(() => {
      setState({
        isLoading: true,
        barVisible: true,
        progress: isBusy ? 35 : 55,
      })
    }, 0)

    const trickleTimer = window.setTimeout(() => {
      setState((prev) =>
        prev.barVisible
          ? {
              ...prev,
              progress: Math.max(prev.progress, isBusy ? 78 : 92),
            }
          : prev
      )
    }, 90)

    if (!isBusy && pathChanged) {
      const finishTimer = window.setTimeout(() => {
        setState({
          isLoading: false,
          barVisible: true,
          progress: 100,
        })
      }, 180)

      const hideTimer = window.setTimeout(() => {
        setState({
          isLoading: false,
          barVisible: false,
          progress: 0,
        })
      }, 360)

      return () => {
        window.clearTimeout(startTimer)
        window.clearTimeout(trickleTimer)
        window.clearTimeout(finishTimer)
        window.clearTimeout(hideTimer)
      }
    }

    return () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(trickleTimer)
    }
  }, [pathname, isBusy])

  return state
}
