import { useEffect, useState } from "react"

export function useActivityClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 60000 - (now % 60000))
    return () => window.clearTimeout(timer)
  }, [now])
  return now
}
