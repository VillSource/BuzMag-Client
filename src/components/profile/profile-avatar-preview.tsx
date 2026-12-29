import * as React from "react"
import { CameraIcon, Loader2Icon, PencilIcon, Trash2Icon } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "@/components/ui/toast"
import type { ProfileIdentityData } from "@/lib/profile/profile-types"

const PROFILE_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"]

export function ProfileAvatarPreview({
  identity,
  employeeCode,
  jobTitle,
  isUpdatingImage,
  onUploadImage,
  onRemoveImage,
}: Readonly<{
  identity: ProfileIdentityData
  employeeCode: string
  jobTitle: string
  isUpdatingImage: boolean
  onUploadImage: (file: File) => Promise<unknown>
  onRemoveImage: () => Promise<unknown>
}>) {
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) {
      return
    }
    if (!PROFILE_IMAGE_TYPES.includes(file.type)) {
      toast.add({
        type: "error",
        title: "Unsupported photo format",
        description: "Choose a PNG, JPEG, WebP, or GIF image.",
      })
      return
    }
    void onUploadImage(file)
  }

  return (
    <div className="flex flex-col items-start gap-3 lg:items-center lg:text-center">
      <span className="text-xs font-medium text-muted-foreground">Profile picture</span>

      <div className="relative">
        <Avatar className="size-48 border text-4xl">
          {identity.imageUrl && <AvatarImage src={identity.imageUrl} alt={identity.fullName} />}
          <AvatarFallback className="text-4xl font-semibold">{identity.initials}</AvatarFallback>
        </Avatar>

        <input
          ref={fileInputRef}
          type="file"
          accept={PROFILE_IMAGE_TYPES.join(",")}
          className="hidden"
          onChange={handleFileChange}
        />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isUpdatingImage}
                className="absolute bottom-1 left-1 gap-1 bg-background shadow-sm"
              />
            }
          >
            {isUpdatingImage ? (
              <Loader2Icon className="size-3 animate-spin" />
            ) : (
              <PencilIcon className="size-3" />
            )}
            <span>{isUpdatingImage ? "Saving..." : "Edit"}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
              <CameraIcon />
              <span>Upload a photo...</span>
            </DropdownMenuItem>
            {identity.imageUrl && (
              <DropdownMenuItem variant="destructive" onClick={() => void onRemoveImage()}>
                <Trash2Icon />
                <span>Remove photo</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col gap-1 lg:items-center">
        <span className="text-xs font-medium">{jobTitle}</span>
        <Badge variant="outline" className="w-fit font-mono text-[10px]">
          {employeeCode}
        </Badge>
      </div>
    </div>
  )
}
