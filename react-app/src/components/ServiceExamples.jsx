import { useState } from 'react'

const JOBS = [
  { id: 'TR-2048', title: 'Move pallet to dispatch', place: 'Storage A → Dispatch 02', state: 'In progress', machine: 'AMR-07', source: 'Warehouse management system', detail: 'The pallet is in transit. Dispatch sees the same task state as the fleet operator.', steps: ['Task received', 'Robot assigned', 'In transit', 'Delivery confirmation'], at: 2 },
  { id: 'TR-2049', title: 'Replenish picking station', place: 'Receiving → Station 04', state: 'Queued', machine: 'Awaiting assignment', source: 'Warehouse management system', detail: 'The request is validated and waiting for a robot. The station can see that replenishment is queued.', steps: ['Task received', 'Robot assigned', 'In transit', 'Delivery confirmation'], at: 0 },
  { id: 'CH-0312', title: 'Return to charge bay', place: 'Aisle B → Charge bay 03', state: 'Needs attention', machine: 'AMR-12', source: 'Fleet battery telemetry', detail: 'The requested charge bay is occupied. The operator needs to review the assignment before dispatch.', steps: ['Low battery signal', 'Bay requested', 'Assignment review', 'Charging'], at: 2 },
]

export function ProductWorkbench() {
  const [selected, setSelected] = useState(0)
  const job = JOBS[selected]
  return <figure className="workbench" aria-label="Example operations application">
    <div className="workbench-bar"><span className="workbench-mark" aria-hidden="true">a.</span><b>Operations workspace</b><span>Product study</span></div>
    <div className="workbench-title"><div><span className="example-label">Warehouse / tasks</span><h2>The shift in front of you.</h2></div><span className="example-tag">Sample data</span></div>
    <div className="workbench-jobs" role="group" aria-label="Inspect a sample task">
      {JOBS.map((j, i) => <button type="button" key={j.id} aria-pressed={selected === i} onClick={() => setSelected(i)} className={selected === i ? 'selected' : ''}>
        <span className="job-ref">{j.id}</span><strong>{j.title}</strong><span className={'job-state state-' + i}>{j.state}</span><span aria-hidden="true">↗</span>
      </button>)}
    </div>
    <div className="workbench-detail" role="status">
      <div className="job-detail-heading"><div><span className="example-label">Selected task / {job.id}</span><h3>{job.place}</h3></div><span>{job.machine}</span></div>
      <ol className="job-timeline">{job.steps.map((step, i) => <li key={step} className={i <= job.at ? 'reached' : ''}><i aria-hidden="true" /><span>{step}</span></li>)}</ol>
      <p>{job.detail}</p><span className="job-source">Source: {job.source}</span>
    </div>
    <figcaption>Interactive interface study. Select a task to inspect its route, state and next step.</figcaption>
  </figure>
}
