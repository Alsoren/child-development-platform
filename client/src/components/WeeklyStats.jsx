import { getWeekStats } from '../api/stats';
import { useWeekly } from '../hooks/useWeekly';
import WeekNav from './WeekNav';

// US-M7-01: the task completion rate of the selected week. The number comes from the server,
// where it is computed by application code (never by the AI).
export default function WeeklyStats({ childId }) {
  const { data, error, prev, next } = useWeekly(getWeekStats, childId);

  return (
    <div className="mt-3 flex flex-col gap-3">
      <WeekNav weekStart={data?.weekStart} weekEnd={data?.weekEnd} onPrev={prev} onNext={next} />

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

      {data && data.rate === null && <p className="text-sm text-slate-500">No tasks this week.</p>}

      {data && data.rate !== null && (
        <div className="flex flex-col gap-2">
          <p className="text-sm">
            <span className="text-2xl font-semibold">{data.rate}%</span>
            <span className="ml-2 text-slate-500">of tasks done ({data.done} of {data.total})</span>
          </p>
          <div role="progressbar" aria-label="Task completion rate" aria-valuenow={data.rate}
            aria-valuemin={0} aria-valuemax={100} className="h-2 w-full rounded-full bg-slate-200">
            <div className="h-2 rounded-full bg-green-600" style={{ width: `${data.rate}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
