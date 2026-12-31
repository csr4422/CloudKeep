import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FolderPlusIcon, MoreHorizontalIcon } from 'lucide-react'
import { toast } from 'sonner'
import { createFolder, deleteFolder, moveFolder, renameFolder } from '@/api/files'
import { FolderPicker } from '@/components/FolderPicker'
import { errorMessage } from '@/lib/actionError'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

const messages = {
  create: 'Folder created.',
  rename: 'Folder renamed.',
  move: 'Folder moved.',
  delete: 'Folder deleted.',
}

export function FolderActions({ account, parent, folder, href, disabled }) {
  const client = useQueryClient()
  const nameId = useId()
  const [dialog, setDialog] = useState(null)
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: ({ action, value }) => {
      switch (action) {
        case 'create': return createFolder(account, parent, value)
        case 'rename': return renameFolder(folder.id, value)
        case 'move': return moveFolder(folder.id, value)
        case 'delete': return deleteFolder(folder.id)
        default: throw new Error('Unknown folder action')
      }
    },
    onSuccess: async (_, { action }) => {
      setDialog(null)
      toast.success(messages[action])
      // Ancestor queries build their paths using cached folder details.
      await client.invalidateQueries({ queryKey: ['folder', account] })
      await Promise.all(['folderAncestors', 'folders', 'files'].map((key) =>
        client.invalidateQueries({ queryKey: [key, account] })
      ))
    },
    onError: (err, { action }) => {
      const status = err.response?.status
      const partialDelete = action === 'delete' && (!status || status === 400 || status >= 500)
      setError(errorMessage(err) + (partialDelete ? ' Some stored files may already have been removed.' : ''))
    },
  })
  const pending = mutation.isPending
  const creating = dialog === 'create'

  function show(action) {
    setName(folder?.name ?? '')
    setError('')
    setDialog(action)
  }

  function close() {
    if (!pending) setDialog(null)
  }

  function submit(value) {
    if (pending) return
    setError('')
    mutation.mutate({ action: dialog, value })
  }

  function submitName(event) {
    event.preventDefault()
    const value = name.trim()
    if (!value) return setError('Enter a folder name.')
    if (Array.from(value).length > 255) return setError('Use at most 255 characters.')
    submit(value)
  }

  const alert = error && <p id={`${nameId}-error`} className="text-sm text-red-700" role="alert">{error}</p>
  return (
    <>
      {folder ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" disabled={pending} aria-label={`Actions for folder ${folder.name}`}>
              <MoreHorizontalIcon aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={pending} asChild><Link to={href}>Open</Link></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem disabled={pending} onSelect={() => show('rename')}>Rename</DropdownMenuItem>
            <DropdownMenuItem disabled={pending} onSelect={() => show('move')}>Move</DropdownMenuItem>
            <DropdownMenuItem disabled={pending} variant="destructive" onSelect={() => show('delete')}>Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button className="sm:ml-auto" variant="outline" disabled={disabled || pending} onClick={() => show('create')}>
          <FolderPlusIcon aria-hidden="true" />New folder
        </Button>
      )}
      <Dialog open={creating || dialog === 'rename' || dialog === 'move'} onOpenChange={(open) => { if (!open) close() }}>
        <DialogContent showCloseButton={!pending}>
          <DialogHeader>
            <DialogTitle>{creating ? 'New folder' : dialog === 'move' ? 'Move folder' : 'Rename folder'}</DialogTitle>
            <DialogDescription className="break-all">{creating ? 'Create a folder in the current location.' : folder?.name}</DialogDescription>
          </DialogHeader>
          {dialog === 'move' ? (
            <>
              {alert}
              <FolderPicker account={account} currentFolder={parent} excludedFolderId={folder.id}
                pending={pending} onNavigate={() => setError('')} onCancel={close} onMove={submit} />
            </>
          ) : (
            <form noValidate onSubmit={submitName} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={nameId}>Folder name</Label>
                <Input id={nameId} value={name} disabled={pending} autoFocus
                  onChange={(event) => { setName(event.target.value); setError('') }}
                  aria-invalid={Boolean(error)} aria-describedby={error ? `${nameId}-error` : undefined} />
                {alert}
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button>
                <Button type="submit" disabled={pending}>{pending ? 'Saving…' : creating ? 'Create' : 'Save'}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
      {folder && (
        <AlertDialog open={dialog === 'delete'} onOpenChange={(open) => { if (!open) close() }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete folder?</AlertDialogTitle>
              <AlertDialogDescription className="break-all">
                Permanently delete “{folder.name}” and all files and subfolders inside it? This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {alert}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={pending} onClick={() => submit()}>{pending ? 'Deleting…' : 'Delete'}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  )
}
