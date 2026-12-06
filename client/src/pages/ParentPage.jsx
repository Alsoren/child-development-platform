import { useEffect, useState } from 'react';
import AppLayout, { Section } from '../components/AppLayout';
import Documents from '../components/Documents';
import Entries from '../components/Entries';
import LinkedSpecialists from '../components/LinkedSpecialists';
import SummaryCard from '../components/SummaryCard';
import TaskBoard from '../components/TaskBoard';
import WeeklySchedule from '../components/WeeklySchedule';
import WeeklyStats from '../components/WeeklyStats';
import { getChildren } from '../api/links';

export default function ParentPage() {
  const [children, setChildren] = useState([]);
  const [childId, setChildId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getChildren()
      .then((data) => {
        setChildren(data.children);
        if (data.children.length > 0) setChildId(data.children[0].id);
      })
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AppLayout title="Parent dashboard">
      {error && <p role="alert" className="text-sm text-red-600 md:col-span-2">{error}</p>}

      {children.length > 1 && (
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          Child
          <select value={childId ?? ''} onChange={(e) => setChildId(Number(e.target.value))}
            className="p-1.5 border border-slate-300 rounded-md bg-white">
            {children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
      )}

      <Section title="Weekly schedule">
        {childId && <WeeklySchedule key={childId} childId={childId} />}
      </Section>
      <Section title="Tasks">
        {childId && <TaskBoard key={childId} childId={childId} />}
      </Section>
      <Section title="Linked specialists">
        {childId && <LinkedSpecialists key={childId} childId={childId} />}
      </Section>
      <Section title="Specialist entries">
        {childId && <Entries key={childId} childId={childId} />}
      </Section>
      <Section title="Documents">
        {childId && <Documents key={childId} childId={childId} />}
      </Section>
      <Section title="Weekly statistics">
        {childId && <WeeklyStats key={childId} childId={childId} />}
      </Section>
      <Section title="AI summary">
        {childId && <SummaryCard key={childId} childId={childId} />}
      </Section>
    </AppLayout>
  );
}