import * as React from "react"

type VisibilityListener = (isVisible: boolean) => void

const visibilityListeners = new Map<Element, VisibilityListener>()
let sharedObserver: IntersectionObserver | null = null

function getSharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === "undefined") {
    return null
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibilityListeners.get(entry.target)?.(entry.isIntersecting)
        }
      },
      { rootMargin: "400px 0px", threshold: 0.01 }
    )
  }
  return sharedObserver
}

function unobserveElement(element: Element) {
  visibilityListeners.delete(element)
  if (!sharedObserver) {
    return
  }
  sharedObserver.unobserve(element)
  if (visibilityListeners.size === 0) {
    sharedObserver.disconnect()
    sharedObserver = null
  }
}

export function useElementVisibility<T extends HTMLElement = HTMLDivElement>() {
  const [node, setNode] = React.useState<T | null>(null)
  const [observed, setObserved] = React.useState<{
    node: T | null
    isVisible: boolean
    hasBeenVisible: boolean
  }>({
    node: null,
    isVisible: false,
    hasBeenVisible: false,
  })

  React.useEffect(() => {
    if (!node) {
      return
    }
    const observer = getSharedObserver()
    if (!observer) {
      return
    }
    visibilityListeners.set(node, (intersecting) => {
      setObserved((prev) => ({
        node,
        isVisible: intersecting,
        hasBeenVisible:
          (prev.node === node && prev.hasBeenVisible) || intersecting,
      }))
    })
    observer.observe(node)

    return () => {
      unobserveElement(node)
    }
  }, [node])

  const supportsObserver = typeof IntersectionObserver !== "undefined"
  const isCurrentNode = observed.node === node
  const isVisible = Boolean(node) && (!supportsObserver || (isCurrentNode && observed.isVisible))
  const hasBeenVisible =
    Boolean(node) && (!supportsObserver || (isCurrentNode && observed.hasBeenVisible))

  return { ref: setNode, isVisible, hasBeenVisible }
}
