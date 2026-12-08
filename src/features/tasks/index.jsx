import { useEffect, useRef, useState } from 'react'
import { filterVisible, trace } from '../../access'
import { isTrashed, openTasks } from '../../crm'
import { useStore } from '../../store'
import { taskAssignee } from '../../model'
import { fmtDate, now, ymd } from '../../time'
import { recordPath } from '../../components/Suggestion'
import { Icon } from '../../components/icons'
import { PageHeader } from '../../components/patterns/page-frames'
import { DateRangePicker } from '../../components/patterns/date-range-picker'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { Checkbox } from '../../components/ui/checkbox'
import { Input } from '../../components/ui/input'
import { NativeSelect, NativeSelectOption } from '../../components/ui/native-select'
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '../../components/ui/table'
import { Tabs, TabsContent } from '../../components/ui/tabs'
import { rememberWorkListRow, useCompactWorkList, useWorkListReturn, WorkListEmpty, workListPath, WorkListSearch, WorkListViews } from './work-list'

const TASK_VIEWS = [
  { id: 'my-open', label: 'My open', icon: 'task' },
  { id: 'overdue', label: 'Overdue', icon: 'clock' },
  { id: 'this-week', label: 'This week', icon: 'calendar' },
  { id: 'done', label: 'Done', icon: 'checkCircle' },
]
const taskKey = task => `${task.deal.Id}:${task.Id}`
const taskTitle = task => task.Subject || 'Task'
const plural = count => `${count} ${count === 1 ? 'task' : 'tasks'}`

function weekOf(iso) {
  const monday = new Date(iso)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  const sunday = new Date(monday)
  sunday.setDate(sunday.getDate() + 6)
  return [ymd(monday), ymd(sunday)]
}

function taskViews(deals, userId, day) {
  const today = ymd(day)
  const [monday, sunday] = weekOf(day)
  const open = openTasks({ opps: deals }).sort((a, b) => (a.ActivityDate || '9999').localeCompare(b.ActivityDate || '9999'))
  const done = deals.flatMap(deal => (deal.activity || [])
    .filter(task => task.IsClosed && task.Status === 'Completed' && (task.TaskSubtype === 'Task' || task.CompletedDateTime))
    .map(task => ({ ...task, deal })))
    .sort((a, b) => (b.CompletedDateTime || b.ActivityDate || '').localeCompare(a.CompletedDateTime || a.ActivityDate || ''))
  return {
    'my-open': open.filter(task => !task.raya?.assigneeWhoId && task.OwnerId === userId),
    overdue: open.filter(task => task.ActivityDate && task.ActivityDate < today),
    'this-week': open.filter(task => task.ActivityDate >= monday && task.ActivityDate <= sunday),
    done,
  }
}

function groupTasks(tasks, view, today) {
  if (view === 'done') return [{ label: 'Completed', tasks }]
  return [
    { label: 'Overdue', tasks: tasks.filter(task => task.ActivityDate && task.ActivityDate < today) },
    { label: 'Due today', tasks: tasks.filter(task => task.ActivityDate === today) },
    { label: 'Later', tasks: tasks.filter(task => task.ActivityDate > today) },
    { label: 'No due date', tasks: tasks.filter(task => !task.ActivityDate) },
  ].filter(group => group.tasks.length)
}

function NewTaskForm({ deals, today, onAdd, onCancel }) {
  const [subject, setSubject] = useState('')
  const [deal, setDeal] = useState(deals.length === 1 ? deals[0].Id : '')
  const [due, setDue] = useState(today)
  const [dateEdited, setDateEdited] = useState(false)
  const subjectField = useRef(null)
  const canSubmit = subject.trim() && due && !dateEdited && deals.some(option => option.Id === deal)
  useEffect(() => { subjectField.current?.focus() }, [])

  return <form data-task-form="" aria-label="New task" onSubmit={event => {
    event.preventDefault()
    if (canSubmit && !event.currentTarget.querySelector('[aria-invalid="true"]')) onAdd(deal, subject.trim(), due)
  }} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !event.target.closest('[data-date="popover"]')) { event.preventDefault(); onCancel() }
  }}>
    <label>Task<Input ref={subjectField} required value={subject} placeholder="What needs to be done?" onChange={event => setSubject(event.target.value)} /></label>
    <label>Deal<NativeSelect required value={deal} onChange={event => setDeal(event.target.value)}>
      <NativeSelectOption value="">Choose a deal</NativeSelectOption>
      {deals.map(option => <NativeSelectOption key={option.Id} value={option.Id}>{option.Name}</NativeSelectOption>)}
    </NativeSelect></label>
    <div data-task-date-field="" onInput={event => { if (event.target.matches('[data-date="input"]')) setDateEdited(true) }}>
      <DateRangePicker mode="single" label="Due date" value={due ? new Date(`${due}T00:00:00`) : null} onChange={date => { setDue(date ? ymd(date) : ''); setDateEdited(false) }} />
      {dateEdited && <span data-task-date-instruction="">Press Enter to confirm the date.</span>}
    </div>
    <div data-task-form-actions="">
      <Button type="button" variant="tonal" theme="neutral" onClick={onCancel}>Cancel</Button>
      <Button type="submit" disabled={!canSubmit}>Add task</Button>
    </div>
  </form>
}

export function TasksPilot() {
  const { state, dispatch, notify, getState, route, navigation, go } = useStore()
  const [adding, setAdding] = useState(false)
  const root = useRef(null)
  const compact = useCompactWorkList(root)
  const columns = compact ? 3 : 5
  const editorOpener = useRef(null)
  const tableAction = useRef(null)
  const day = now()
  const today = ymd(day)
  const userId = state.user?.Id
  const deals = filterVisible(state, state.opps).filter(deal => !isTrashed(deal.Id))
  const editable = new Set(deals.filter(deal => trace(state, userId, deal).level === 'edit').map(deal => deal.Id))
  const openDeals = deals.filter(deal => !deal.IsClosed && editable.has(deal.Id))
  const views = taskViews(deals, userId, day)
  const view = Object.hasOwn(views, route.query.view) ? route.query.view : 'my-open'
  const search = route.query.q || ''
  const term = search.trim().toLowerCase()
  const tasks = views[view].filter(task => !term || [task.Subject, task.deal.Name, taskAssignee(task)].some(text => text?.toLowerCase().includes(term)))
  const done = view === 'done'
  const path = workListPath('/tasks', route.query, {})
  useWorkListReturn(path, root)

  function closeEditor() {
    setAdding(false)
    requestAnimationFrame(() => {
      if (editorOpener.current?.isConnected) editorOpener.current.focus({ preventScroll: true })
      else tableAction.current?.focus({ preventScroll: true })
    })
  }

  function openEditor(event) {
    editorOpener.current = event.currentTarget
    setAdding(true)
  }

  function createTask(dealId, subject, due) {
    dispatch({ type: 'oppActivity', id: dealId, item: { kind: 'task', text: subject, due } })
    closeEditor()
    if (view !== 'my-open' || term) go(workListPath('/tasks', route.query, { view: null, q: null }))
    notify('Task added.')
  }

  function toggleTask(task, eventTarget) {
    const toggles = [...root.current.querySelectorAll('[data-task-toggle]:not([disabled])')]
    const index = toggles.indexOf(eventTarget)
    const next = toggles[index + 1] || toggles[index - 1]
    const update = { type: 'oppTask', id: task.deal.Id, task: task.Id }
    dispatch(update)
    const applyFocus = Boolean(eventTarget) && eventTarget === document.activeElement
    if (applyFocus) requestAnimationFrame(() => {
      if (next?.isConnected) next.focus({ preventScroll: true })
      else if (tableAction.current && !tableAction.current.disabled) tableAction.current.focus({ preventScroll: true })
      else root.current?.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true })
    })
    notify(done ? 'Task reopened.' : 'Task done.', { label: 'Undo', onClick: () => {
      const live = getState().opps.find(deal => deal.Id === update.id)?.activity?.find(item => item.Id === update.task)
      if (live && live.IsClosed === !done) dispatch(update)
    } })
  }

  return <section ref={root} data-work-list="tasks" aria-labelledby="tasks-title">
    <PageHeader title="Tasks" titleId="tasks-title" icon="task" variant="section" count={views[view].length}
      primary={{ id: 'new-task', label: 'New task', icon: 'plus', variant: 'solid', disabled: !openDeals.length || adding, onSelect: openEditor }} />
    <Tabs className="gap-0" value={view} onValueChange={value => go(workListPath('/tasks', route.query, { view: value === 'my-open' ? null : value }))} activationMode="manual" data-work-list-tabs="">
      <WorkListViews label="Task views" items={TASK_VIEWS.map(item => ({ ...item, count: views[item.id].length }))} value={view} />
      <TabsContent value={view} data-work-list-body="">
        <div data-work-list-tools="">
          <WorkListSearch label="Search tasks" value={search} onChange={value => navigation.replace(workListPath('/tasks', route.query, { q: value }))} />
        </div>
        {adding && <NewTaskForm deals={openDeals} today={today} onAdd={createTask} onCancel={closeEditor} />}
        <div data-work-list-frame="">
          {tasks.length > 0 ? <Table aria-label={`${TASK_VIEWS.find(item => item.id === view).label} tasks`}>
            <TableHeader><TableRow>
              <TableHead scope="col" data-task-check=""><span className="sr-only">Completion</span></TableHead>
              <TableHead scope="col">Task</TableHead>
              {!compact && <><TableHead scope="col" data-task-detail="deal">Deal</TableHead>
              <TableHead scope="col" data-task-detail="assignee">Assignee</TableHead></>}
              <TableHead scope="col" className="text-right" data-work-list-date="">{done ? 'Completed' : 'Due date'}</TableHead>
            </TableRow></TableHeader>
            {groupTasks(tasks, view, today).map(group => <TableBody key={group.label} aria-label={group.label}>
              <TableRow data-work-list-group=""><th scope="rowgroup" colSpan={columns}><span>{group.label}</span><Badge variant="count">{group.tasks.length}</Badge></th></TableRow>
              {group.tasks.map(task => {
                const date = done && task.CompletedDateTime ? ymd(task.CompletedDateTime) : task.ActivityDate
                const owner = task.OwnerId === userId && !task.raya?.assigneeWhoId ? 'You' : taskAssignee(task)
                return <TableRow key={taskKey(task)} data-work-list-row="">
                  <TableCell data-task-check=""><Checkbox checked={done} data-task-toggle="" disabled={!editable.has(task.deal.Id)}
                    aria-label={`${done ? 'Reopen' : 'Complete'}: ${taskTitle(task)}`} onCheckedChange={() => {
                      const target = [...root.current.querySelectorAll('[data-task-toggle]')].find(node => node.dataset.taskToggleId === taskKey(task))
                      toggleTask(task, target)
                    }} data-task-toggle-id={taskKey(task)} /></TableCell>
                  <TableCell className="whitespace-normal" data-work-list-name="">
                    <a id={`task-link-${taskKey(task)}`} href={`#${recordPath('deal', task.deal.Id)}`} onClick={event => rememberWorkListRow(event, path)}>{taskTitle(task)}</a>
                    {compact && <span data-task-compact="">{task.deal.Name}<span aria-hidden="true"> · </span>{owner}</span>}
                  </TableCell>
                  {!compact && <><TableCell className="whitespace-normal" data-task-detail="deal">{task.deal.Name}</TableCell>
                  <TableCell className="whitespace-normal" data-task-detail="assignee">{owner}</TableCell></>}
                  <TableCell data-work-list-date="" data-overdue={!done && group.label === 'Overdue' || undefined}>{date ? <time dateTime={date}>{fmtDate(date)}</time> : 'No date'}</TableCell>
                </TableRow>
              })}
            </TableBody>)}
            <TableFooter className="border-0 bg-transparent"><TableRow><TableCell colSpan={columns} className="p-0">
              <TaskFooter actionRef={tableAction} count={tasks.length} disabled={!openDeals.length || adding} onAdd={openEditor} />
            </TableCell></TableRow></TableFooter>
          </Table> : <>
            <WorkListEmpty icon={term ? 'search' : 'task'} title={term ? 'No matching tasks' : done ? 'No completed tasks' : 'No tasks in this view'}
              description={term ? 'Try a different task, deal, or assignee.' : done ? 'Tasks appear here after you complete them.' : 'Tasks on your deals appear here when they match this view.'} />
            <TaskFooter actionRef={tableAction} count={0} disabled={!openDeals.length || adding} onAdd={openEditor} />
          </>}
        </div>
      </TabsContent>
    </Tabs>
  </section>
}

function TaskFooter({ actionRef, count, disabled, onAdd }) {
  return <div data-work-list-footer="">
    <Button ref={actionRef} type="button" size="sm" variant="ghost" disabled={disabled} onClick={onAdd}><Icon name="plus" size="sm" />New task</Button>
    <span role="status">{plural(count)}</span>
  </div>
}
