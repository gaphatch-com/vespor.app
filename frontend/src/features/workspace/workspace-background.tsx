"use client"
import { useEffect, useRef, useState } from "react"
import { ImagePlus } from "lucide-react"
const DEFAULT = "/images/workspace/macbook-desk.png"
function backgroundStore(
  value?: Blob | "none" | "default"
): Promise<Blob | "none" | "default" | undefined> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("vespor-appearance", 1)
    request.onupgradeneeded = () =>
      request.result.createObjectStore("preferences")
    request.onerror = () => reject(new Error("Browser storage unavailable"))
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction(
        "preferences",
        value === undefined ? "readonly" : "readwrite"
      )
      const store = transaction.objectStore("preferences")
      const operation =
        value === undefined
          ? store.get("background")
          : store.put(value, "background")
      let result: Blob | "none" | "default" | undefined
      operation.onsuccess = () => {
        result = operation.result
      }
      transaction.oncomplete = () => {
        db.close()
        resolve(result)
      }
      transaction.onerror = () => {
        db.close()
        reject(new Error("Couldn't save background"))
      }
      transaction.onabort = () => {
        db.close()
        reject(new Error("Couldn't save background"))
      }
    }
  })
}
export function useWorkspaceBackground() {
  const [image, setImage] = useState(DEFAULT)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const blobUrl = useRef("")
  function apply(value: Blob | "none" | "default") {
    if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
    blobUrl.current = value instanceof Blob ? URL.createObjectURL(value) : ""
    setImage(
      value instanceof Blob ? blobUrl.current : value === "none" ? "" : DEFAULT
    )
  }
  useEffect(() => {
    let active = true
    void backgroundStore()
      .then((value) => {
        if (
          active &&
          (value instanceof Blob || value === "none" || value === "default")
        )
          apply(value)
      })
      .catch(() => {})
    return () => {
      active = false
      if (blobUrl.current) URL.revokeObjectURL(blobUrl.current)
    }
  }, [])
  async function save(value: File | "none" | "default") {
    setError("")
    if (
      value instanceof File &&
      (!["image/jpeg", "image/png", "image/webp"].includes(value.type) ||
        value.size > 8 * 1024 * 1024)
    ) {
      setError("Choose a JPG, PNG or WebP image up to 8 MB.")
      return
    }
    setBusy(true)
    try {
      if (value instanceof File) {
        const decoded = await createImageBitmap(value)
        decoded.close()
      }
      await backgroundStore(value)
      apply(value)
    } catch {
      setError(
        "Couldn't save this background. Check the image and browser storage, then try again."
      )
    } finally {
      setBusy(false)
    }
  }
  return { image, error, busy, save }
}
export function BackgroundSettings({
  background,
}: {
  background: ReturnType<typeof useWorkspaceBackground>
}) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <section className="dw-background-settings">
      <h3>Workspace background</h3>
      <p>
        Choose your own desk view. Images stay in this browser and are not
        uploaded to your account.
      </p>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void background.save(file)
          e.target.value = ""
        }}
      />
      <div className="dw-background-actions">
        <button
          className="dw-button"
          disabled={background.busy}
          onClick={() => input.current?.click()}
        >
          <ImagePlus size={17} />
          Upload image
        </button>
        <button
          className="dw-button secondary"
          disabled={background.busy}
          onClick={() => void background.save("default")}
        >
          Desk background
        </button>
        <button
          className="dw-button secondary"
          disabled={background.busy}
          onClick={() => void background.save("none")}
        >
          No image
        </button>
      </div>
      <small>JPG, PNG or WebP · up to 8 MB · saved on this device</small>
      {background.error && (
        <p role="alert" className="dw-form-error">
          {background.error}
        </p>
      )}
    </section>
  )
}
