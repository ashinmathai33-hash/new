import React, { useState } from 'react';
import { Droplets, Dumbbell, Sparkles } from 'lucide-react';
import {
  Button,
  Card,
  ChecklistItem,
  EmptyState,
  ListRow,
  PageHeader,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  StatusChip,
  Toast
} from './index';

export const UIPreview: React.FC = () => {
  const [segment, setSegment] = useState<'a' | 'b' | 'c'>('a');
  const [checked, setChecked] = useState(false);

  return (
    <Screen>
      <PageHeader
        title="Design System Preview"
        subtitle="Level Up UI primitives across Dark & Light themes"
      />

      <Card>
        <SectionHeader title="Segmented Control & Status Chips" meta="12px+ type scale" />
        <div className="space-y-3 mt-3">
          <SegmentedControl
            value={segment}
            onChange={setSegment}
            options={[
              { id: 'a', label: 'Session' },
              { id: 'b', label: 'Plan', badge: 3 },
              { id: 'c', label: 'Tests' }
            ]}
          />
          <div className="flex flex-wrap gap-2">
            <StatusChip status="not_started" />
            <StatusChip status="in_progress" />
            <StatusChip status="done" />
          </div>
        </div>
      </Card>

      <Card>
        <SectionHeader title="Progress & Buttons" />
        <div className="space-y-4 mt-3">
          <ProgressBar value={5} max={9} />
          <div className="flex items-center gap-4">
            <ProgressRing value={1450} max={2000} label="1.45 L" sublabel="of 2.0 L" />
            <div className="flex flex-wrap gap-2">
              <Button variant="primary">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="destructive">Delete</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <SectionHeader title="List Rows & Checklist" />
        <div className="space-y-2 mt-3">
          <ListRow
            icon={<Droplets className="w-5 h-5" />}
            title="Water intake"
            detail="1,450 / 2,000 ml"
            trailing={<StatusChip status="in_progress" />}
          />
          <ListRow
            icon={<Dumbbell className="w-5 h-5" />}
            title="Standard workout"
            detail="35 min · Hostel mode"
            trailing={<StatusChip status="not_started" />}
          />
          <ChecklistItem
            title="Morning stretch 5 min"
            detail="Mobility & posture"
            time="06:20"
            xp={15}
            completed={checked}
            onToggle={() => setChecked(!checked)}
          />
        </div>
      </Card>

      <Toast title="Completed Morning Stretch" description="+15 XP added" onUndo={() => setChecked(false)} />
      <Skeleton className="h-14 w-full" />
      <EmptyState
        icon={<Sparkles className="w-5 h-5" />}
        title="Everything clear"
        description="Empty states explain what to do next and offer one clear action."
        actionLabel="Add item"
        onAction={() => {}}
      />
    </Screen>
  );
};
