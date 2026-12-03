import { Plus } from "lucide-react"

export function AddWorkspaceControl({ onAdd }: { onAdd: () => void }) {
  return (
    <button className="dw-add-board" onClick={onAdd}>
      <span className="dw-board-hint">Choose what matters to you</span>
      <span>Add widgets</span>
      <i>
        <Plus size={28} />
      </i>
    </button>
  )
}
