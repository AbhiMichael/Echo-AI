import React, { useEffect, useState } from 'react';
import { Database, Bell, Plus, CheckCircle2 } from 'lucide-react';
import axios from 'axios';

export const MemoryPanel = () => {
  const [reminders, setReminders] = useState([]);
  const [newReminder, setNewReminder] = useState('');
  const [dueDate, setDueDate] = useState('');

  const fetchReminders = () => {
    axios.get('http://127.0.0.1:8000/api/reminders')
      .then(res => setReminders(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchReminders();
  }, []);

  const handleAddReminder = (e) => {
    e.preventDefault();
    if (!newReminder.trim()) return;
    axios.post('http://127.0.0.1:8000/api/reminders', {
      title: newReminder.trim(),
      due_date: dueDate || null
    }).then(() => {
      setNewReminder('');
      setDueDate('');
      fetchReminders();
    });
  };

  return (
    <div className="h-full glass-panel rounded-2xl p-5 overflow-y-auto border border-cyan-500/20 space-y-6">
      <div className="flex items-center justify-between border-b border-cyan-500/20 pb-3">
        <div className="flex items-center gap-2">
          <Database className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
            Structured SQLite Long-Term Memory
          </h2>
        </div>
        <span className="text-[10px] font-mono text-cyan-400/80">assistant.db</span>
      </div>

      {/* Add Reminder Form */}
      <form onSubmit={handleAddReminder} className="p-4 rounded-xl glass-card border border-cyan-500/20 space-y-3">
        <h3 className="text-xs font-mono text-cyan-300 font-bold uppercase flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400" />
          Create New Task / Reminder
        </h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            placeholder="Reminder details..."
            value={newReminder}
            onChange={(e) => setNewReminder(e.target.value)}
            className="flex-1 bg-slate-950/80 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <input
            type="text"
            placeholder="Due date (e.g. Tomorrow 10 AM)"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-48 bg-slate-950/80 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-xs font-bold font-mono flex items-center justify-center gap-1 transition"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </form>

      {/* Active Reminders List */}
      <div>
        <h3 className="text-xs font-mono text-cyan-400/80 tracking-wide uppercase mb-3">
          Active Reminders ({reminders.length})
        </h3>
        {reminders.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-500 font-mono text-xs text-center">
            No active reminders stored in database.
          </div>
        ) : (
          <div className="space-y-2">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="p-3 rounded-xl glass-card border border-cyan-500/20 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 text-cyan-400 shrink-0" />
                  <div>
                    <div className="text-xs font-medium text-slate-100">{rem.title}</div>
                    <div className="text-[10px] font-mono text-slate-400">
                      Due: {rem.due_date || 'No set deadline'} • Saved: {rem.created_at}
                    </div>
                  </div>
                </div>
                <CheckCircle2 className="w-4 h-4 text-emerald-400 cursor-pointer hover:scale-110 transition" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
