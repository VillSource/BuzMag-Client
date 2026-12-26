import {
  GlobeIcon,
  MonitorIcon,
  SmartphoneIcon,
  TabletIcon,
} from "lucide-react"

export function SessionDeviceIcon({
  deviceType,
  className = "size-4 text-muted-foreground",
}: Readonly<{
  deviceType: string
  className?: string
}>) {
  const normalized = deviceType.toLowerCase()
  if (normalized.includes("mobile") || normalized.includes("phone")) {
    return <SmartphoneIcon className={className} />
  }
  if (normalized.includes("tablet")) {
    return <TabletIcon className={className} />
  }
  if (normalized.includes("desktop") || normalized.includes("pc")) {
    return <MonitorIcon className={className} />
  }
  return <GlobeIcon className={className} />
}
