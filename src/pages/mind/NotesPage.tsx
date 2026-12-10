import React from 'react';
import { useAppContext } from '../../context/AppContext';
import { NotesModule } from '../../components/modules/notes/NotesModule';
import { PageShell } from '../../ui';

export const NotesPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { notes, saveNotes, setIsQuickNoteOpen } = useAppContext();
  return (
    <PageShell title="Notes" backLabel="More" onBack={onBack}>
      <NotesModule notes={notes} onSaveNotes={saveNotes} onOpenQuickNote={() => setIsQuickNoteOpen(true)} />
    </PageShell>
  );
};
