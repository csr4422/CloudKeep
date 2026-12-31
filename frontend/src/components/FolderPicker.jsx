import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FolderIcon } from 'lucide-react'
import { listFolders } from '@/api/files'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'

export function FolderPicker({ account, currentFolder, excludedFolderId, pending, onNavigate, onCancel, onMove }) {
  const [path, setPath] = useState([])
  function navigateTo(nextPath) {
    onNavigate?.()
    setPath(nextPath)
  }

  const target = path.at(-1)?.id ?? null
  const query = useQuery({
    queryKey: ['folders', account, target == null ? null : String(target)],
    queryFn: ({ signal }) => listFolders({ account, folder: target, signal }),
  })
  const isCurrent = String(target ?? '') === String(currentFolder ?? '')
  const excluded = (id) => excludedFolderId != null && String(id) === String(excludedFolderId)
  const canMove = !pending && !isCurrent && !excluded(target) && query.isSuccess
  const currentMessage = excludedFolderId == null
    ? 'This is the file’s current folder.'
    : 'This is the folder’s current parent.'
  return (
    <>
      <nav aria-label="Destination folder" className="flex min-w-0 flex-wrap gap-1 text-sm">
        <Button variant="ghost" disabled={pending} onClick={() => navigateTo([])}>Root</Button>
        {path.map((folder, index) => <Button key={folder.id} variant="ghost" className="min-w-0 max-w-full" disabled={pending} onClick={() => navigateTo(path.slice(0, index + 1))}><span className="truncate">/ {folder.name}</span></Button>)}
      </nav>
      <div className="max-h-60 min-h-24 overflow-auto rounded-lg border p-2" aria-busy={query.isFetching}>
        {query.isPending ? <p role="status" className="p-2 text-sm">Loading folders…</p> : query.isError ? (
          <div role="alert" className="p-2"><p>Couldn’t load folders.</p><Button variant="outline" disabled={query.isFetching || pending} onClick={() => query.refetch()}>Try again</Button></div>
        ) : query.data.length ? query.data.map((folder) => (
          <Button key={folder.id} variant="ghost" className="h-auto w-full justify-start py-2 text-left whitespace-normal" disabled={pending || excluded(folder.id)} onClick={() => navigateTo([...path, folder])}>
            <FolderIcon aria-hidden="true" /><span className="break-all">{folder.name}</span>
          </Button>
        )) : <p className="p-2 text-sm text-zinc-500">No subfolders.</p>}
      </div>
      <p className="break-all text-sm text-zinc-500">{isCurrent ? `${currentMessage} Choose another destination.` : `Destination: ${path.at(-1)?.name || 'Root'}`}</p>
      <DialogFooter>
        <Button variant="outline" disabled={pending} onClick={onCancel}>Cancel</Button>
        <Button disabled={!canMove} onClick={() => canMove && onMove(target)}>{pending ? 'Moving…' : 'Move here'}</Button>
      </DialogFooter>
    </>
  )
}
