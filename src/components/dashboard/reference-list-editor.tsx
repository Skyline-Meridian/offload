'use client'

import { GripVertical, Pencil } from 'lucide-react'
import { useActionState, useState } from 'react'
import {
  Button as AriaButton,
  DropIndicator,
  GridList,
  GridListItem,
  isTextDropItem,
  useDragAndDrop,
  type Key,
} from 'react-aria-components'

import { saveReferenceListAction } from '@/actions/staff'
import { FormMessage } from '@/components/forms/form-message'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { idleFormState, type FormState } from '@/lib/form-state'
import { keyFromText, uniqueKey } from '@/lib/key'

export type ReferenceEditorItem = { id: string; label: string; country: string; isNew: boolean }

type Props = {
  /** The list being edited, for example "leagues". */
  list: string
  /** What one entry is called, for the headings and buttons, for example "league". */
  noun: string
  active: ReferenceEditorItem[]
  inactive: ReferenceEditorItem[]
  /** Shows a country choice for each entry (leagues). The code is taken from the chosen country. */
  countries?: { code: string; name: string }[]
}

const DRAG_TYPE = 'application/x-offload-reference-item'

type Position = 'before' | 'after' | 'on'

function placeAt(
  list: ReferenceEditorItem[],
  moving: ReferenceEditorItem[],
  targetKey: Key | null,
  position: Position,
) {
  const movingIds = new Set(moving.map((item) => item.id))
  const rest = list.filter((item) => !movingIds.has(item.id))
  const at = targetKey === null ? rest.length : rest.findIndex((item) => item.id === targetKey)
  const index = at === -1 ? rest.length : position === 'after' ? at + 1 : at
  return [...rest.slice(0, index), ...moving, ...rest.slice(index)]
}

/** The drag and drop settings of one list. Items move inside it, in from the other list, and out to the other list. */
function useListDrag(items: ReferenceEditorItem[], setItems: (next: ReferenceEditorItem[]) => void) {
  const read = async (dropped: Parameters<typeof isTextDropItem>[0][]): Promise<ReferenceEditorItem[]> =>
    Promise.all(
      dropped
        .filter(isTextDropItem)
        .map(async (item) => JSON.parse(await item.getText(DRAG_TYPE)) as ReferenceEditorItem),
    )
  return useDragAndDrop({
    getItems: (keys) =>
      items
        .filter((item) => keys.has(item.id))
        .map((item) => ({ [DRAG_TYPE]: JSON.stringify(item), 'text/plain': item.label })),
    acceptedDragTypes: [DRAG_TYPE],
    getDropOperation: () => 'move',
    onReorder: (event) =>
      setItems(
        placeAt(
          items,
          items.filter((item) => event.keys.has(item.id)),
          event.target.key,
          event.target.dropPosition,
        ),
      ),
    onInsert: async (event) =>
      setItems(placeAt(items, await read(event.items), event.target.key, event.target.dropPosition)),
    onRootDrop: async (event) => setItems(placeAt(items, await read(event.items), null, 'after')),
    onDragEnd: (event) => {
      // Dropped in the other list: it is added there, so take it out of this one.
      if (event.dropOperation === 'move' && !event.isInternal) {
        setItems(items.filter((item) => !event.keys.has(item.id)))
      }
    },
    renderDropIndicator: (target) => (
      <DropIndicator target={target} className="data-drop-target:bg-accent h-2xs data-drop-target:block" />
    ),
  }).dragAndDropHooks
}

function ItemList({
  title,
  hint,
  items,
  setItems,
  empty,
  onEdit,
}: {
  title: string
  hint: string
  items: ReferenceEditorItem[]
  setItems: (next: ReferenceEditorItem[]) => void
  empty: string
  onEdit: (item: ReferenceEditorItem) => void
}): React.JSX.Element {
  const dragAndDropHooks = useListDrag(items, setItems)
  return (
    <Card as="section">
      <div className="flex flex-col gap-2xs">
        <h2 className="text-h4">
          {title} ({items.length})
        </h2>
        <p className="text-hint">{hint}</p>
      </div>
      <GridList
        aria-label={title}
        items={items}
        dragAndDropHooks={dragAndDropHooks}
        renderEmptyState={() => <p className="text-hint border-thin border-border p-md text-center">{empty}</p>}
        className="data-drop-target:bg-accent-surface flex min-h-4xl flex-col gap-xs outline-none"
      >
        {(item) => (
          <GridListItem
            id={item.id}
            textValue={item.label}
            className="bg-white border-thin border-border data-dragging:opacity-60 data-focus-visible:border-accent flex items-center gap-sm px-sm py-xs outline-none"
          >
            <AriaButton slot="drag" aria-label={`Move ${item.label}`} className="text-text-light cursor-grab">
              <Icon icon={GripVertical} size="md" />
            </AriaButton>
            <span className="text-body flex-1" title={item.id}>
              {item.label}
              {item.isNew ? <span className="text-hint"> (new)</span> : null}
            </span>
            {item.country ? <span className="text-chip bg-surface px-xs rounded-pill">{item.country}</span> : null}
            <AriaButton
              aria-label={`Edit ${item.label}`}
              onPress={() => onEdit(item)}
              className="text-heading hover:text-accent transition-fast cursor-pointer p-2xs"
            >
              <Icon icon={Pencil} size="md" />
            </AriaButton>
          </GridListItem>
        )}
      </GridList>
    </Card>
  )
}

const snapshot = (active: ReferenceEditorItem[], inactive: ReferenceEditorItem[]): string =>
  JSON.stringify({
    active: active.map(({ id, label, country }) => [id, label, country]),
    inactive: inactive.map(({ id, label, country }) => [id, label, country]),
  })

/**
 * One reference list as two lists side by side, active on the left and retired on the right. Entries are dragged to
 * reorder them or to move them between the lists, and one Save button sends everything.
 */
export function ReferenceListEditor({
  list,
  noun,
  active: startActive,
  inactive: startInactive,
  countries,
}: Props): React.JSX.Element {
  const [active, setActive] = useState(startActive)
  const [inactive, setInactive] = useState(startInactive)
  const [saved, setSaved] = useState(() => snapshot(startActive, startInactive))
  const [editingId, setEditingId] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [country, setCountry] = useState('')
  // The country list is not controlled, so a new key makes it show the value that was just set.
  const [formKey, setFormKey] = useState(0)
  const [state, formAction, pending] = useActionState(async (previous: FormState, formData: FormData) => {
    const result = await saveReferenceListAction(previous, formData)
    if (result.status === 'ok') {
      // Saved: what was sent is now what is stored, and the new entries are no longer new.
      const sent = JSON.parse(String(formData.get('payload'))) as {
        active: ReferenceEditorItem[]
        inactive: ReferenceEditorItem[]
      }
      setSaved(snapshot(sent.active, sent.inactive))
      setActive((items) => items.map((item) => ({ ...item, isNew: false })))
      setInactive((items) => items.map((item) => ({ ...item, isNew: false })))
    }
    return result
  }, idleFormState)

  const dirty = snapshot(active, inactive) !== saved
  // The entry being edited, with nothing changed yet: there is nothing to update.
  const editingItem = editingId ? [...active, ...inactive].find((item) => item.id === editingId) : undefined
  const entryUnchanged = Boolean(editingItem && editingItem.label === label.trim() && editingItem.country === country)

  function edit(item: ReferenceEditorItem): void {
    setEditingId(item.id)
    setLabel(item.label)
    setCountry(item.country)
    setFormKey((key) => key + 1)
  }

  function clearForm(): void {
    setEditingId(null)
    setLabel('')
    setCountry('')
    setFormKey((key) => key + 1)
  }

  function submitEntry(event: React.FormEvent): void {
    event.preventDefault()
    const text = label.trim()
    if (!text) return
    const code = country
    if (editingId) {
      const apply = (items: ReferenceEditorItem[]): ReferenceEditorItem[] =>
        items.map((item) => (item.id === editingId ? { ...item, label: text, country: code } : item))
      setActive(apply)
      setInactive(apply)
    } else {
      const id = uniqueKey(text, new Set([...active, ...inactive].map((item) => item.id)), keyFromText(noun))
      setActive([...active, { id, label: text, country: code, isNew: true }])
    }
    clearForm()
  }

  return (
    <div className="flex flex-col gap-lg">
      <Card as="section">
        <h2 className="text-h4">{editingId ? `Edit ${noun}` : `Add a ${noun}`}</h2>
        <form onSubmit={submitEntry} className="flex flex-wrap items-end gap-sm">
          <TextField
            label="Label"
            value={label}
            onChange={setLabel}
            isRequired
            autoComplete="off"
            className="min-w-4xl flex-1"
          />
          {countries ? (
            <Select
              key={formKey}
              name="country"
              label="Country (optional)"
              placeholder="No country"
              defaultValue={country}
              onValueChange={setCountry}
              options={countries.map((c) => ({ value: c.code, label: c.name }))}
              className="min-w-4xl flex-1"
            />
          ) : null}
          <Button type="submit" className="h-control" isDisabled={label.trim() === '' || entryUnchanged}>
            {editingId ? 'Update' : 'Add'}
          </Button>
          {editingId ? (
            <Button type="button" variant="ghost" className="h-control" onPress={clearForm}>
              Cancel
            </Button>
          ) : null}
        </form>
        <p className="text-hint">
          Changes below are only kept after you press Save. Retiring an entry hides it from new choices; people who
          already chose it keep it.
        </p>
      </Card>

      <div className="grid items-start gap-lg md:grid-cols-2">
        <ItemList
          title="Active"
          hint="Shown in the choices, in this order. Drag to change the order."
          items={active}
          setItems={setActive}
          empty="Drop entries here"
          onEdit={edit}
        />
        <ItemList
          title="Inactive"
          hint="Hidden from new choices. Drag an entry here to retire it, or back to the left to bring it back."
          items={inactive}
          setItems={setInactive}
          empty="No inactive entries. Drop an entry here to retire it."
          onEdit={edit}
        />
      </div>

      <form action={formAction} className="flex flex-wrap items-center gap-sm">
        <input type="hidden" name="list" value={list} />
        <input
          type="hidden"
          name="payload"
          value={JSON.stringify({
            active: active.map(({ id, label: name, country: code, isNew }) => ({
              id,
              label: name,
              country: code,
              isNew,
            })),
            inactive: inactive.map(({ id, label: name, country: code, isNew }) => ({
              id,
              label: name,
              country: code,
              isNew,
            })),
          })}
        />
        <Button type="submit" isDisabled={!dirty || pending}>
          Save changes
        </Button>
        {dirty ? <p className="text-hint">You have changes that are not saved.</p> : null}
        <FormMessage state={state} />
      </form>
    </div>
  )
}
