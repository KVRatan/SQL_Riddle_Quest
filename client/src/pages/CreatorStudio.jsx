import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Editor from '@monaco-editor/react';
import { API_URL } from '../config/api';
import { 
  Code, BookOpen, Database, Sparkles, Send, Trophy, Plus, Trash2, 
  Layers, Star, HelpCircle, CheckCircle2 
} from 'lucide-react';

export default function CreatorStudio() {
  const [title, setTitle] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [story, setStory] = useState('');
  const [setupScript, setSetupScript] = useState(`CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL
);

INSERT INTO users (id, name, role) VALUES (1, 'Alice', 'Admin');
INSERT INTO users (id, name, role) VALUES (2, 'Bob', 'Member');
`);

  // Multiple levels support
  const [levels, setLevels] = useState([
    {
      levelNumber: 1,
      title: 'Level 1: Basic Inspection',
      instructions: 'Write a query to find all users with the role "Admin".',
      points: 100,
      groundTruthQuery: `SELECT id, name FROM users WHERE role = 'Admin';`,
      hasCustomSetup: false,
      setupScript: ''
    }
  ]);

  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleAddLevel = () => {
    const nextNum = levels.length + 1;
    setLevels([
      ...levels,
      {
        levelNumber: nextNum,
        title: `Level ${nextNum}: Advanced Challenge`,
        instructions: `Solve the next stage of ${title || 'the quest'}.`,
        points: nextNum * 100,
        groundTruthQuery: `-- Query solution for level ${nextNum}\n`,
        hasCustomSetup: false,
        setupScript: ''
      }
    ]);
  };

  const handleRemoveLevel = (index) => {
    if (levels.length <= 1) return;
    const filtered = levels.filter((_, i) => i !== index).map((lvl, idx) => ({
      ...lvl,
      levelNumber: idx + 1
    }));
    setLevels(filtered);
  };

  const handleLevelChange = (index, field, value) => {
    const updated = [...levels];
    updated[index][field] = value;
    setLevels(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/api/riddles`, 
        { 
          title, 
          difficulty, 
          story, 
          setupScript, 
          groundTruthQuery: levels[0]?.groundTruthQuery || '',
          levels: levels.map(l => ({
            levelNumber: l.levelNumber,
            title: l.title,
            instructions: l.instructions,
            points: parseInt(l.points) || 100,
            groundTruthQuery: l.groundTruthQuery,
            setupScript: l.hasCustomSetup ? l.setupScript : null
          }))
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Quest and all riddle levels published successfully!');
      navigate('/dashboard');
    } catch (err) {
      alert(err.response?.data?.error || 'Error publishing quest');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="bg-purple-500/10 p-3.5 rounded-2xl border border-purple-500/20 shadow-lg shadow-purple-500/5">
          <Code className="w-8 h-8 text-purple-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold text-slate-100">Creator Studio</h1>
          <p className="text-slate-400 text-sm">Design and publish interactive SQL riddles with single or multiple progressive levels</p>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-8 bg-slate-900/60 backdrop-blur-xl p-6 md:p-8 rounded-3xl border border-slate-800 shadow-2xl">
        
        {/* Section 1: Quest Overview */}
        <div className="space-y-6">
          <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-purple-300 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              1. General Quest Overview
            </h2>
            <span className="text-xs text-slate-500">Core Metadata</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <Sparkles className="w-4 h-4 text-purple-400" /> Quest Title
              </label>
              <input 
                className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all" 
                placeholder="e.g. The Payroll Conspiracy"
                required value={title} onChange={e => setTitle(e.target.value)} 
              />
            </div>
            
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <Trophy className="w-4 h-4 text-amber-400" /> Overall Difficulty
              </label>
              <select 
                className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all" 
                value={difficulty} onChange={e => setDifficulty(e.target.value)}
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
          </div>
          
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <BookOpen className="w-4 h-4 text-blue-400" /> Narrative & Quest Lore
            </label>
            <textarea 
              className="w-full px-4 py-3 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-200 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none h-28" 
              placeholder="Describe the storyline. Who are we investigating? What is at stake?"
              required value={story} onChange={e => setStory(e.target.value)} 
            />
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <Database className="w-4 h-4 text-emerald-400" /> Default Database Setup Script (SQLite DDL & DML)
              </label>
              <span className="text-xs text-slate-500">Shared across all levels unless overridden</span>
            </div>
            <div className="h-64 rounded-2xl overflow-hidden border border-slate-800 focus-within:ring-2 focus-within:ring-purple-500 transition-all bg-slate-950">
              <Editor
                height="100%"
                defaultLanguage="sql"
                theme="vs-dark"
                value={setupScript}
                onChange={setSetupScript}
                options={{ minimap: { enabled: false }, fontSize: 13, padding: { top: 12 } }}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Quest Levels */}
        <div className="space-y-6 pt-6 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-lg font-bold text-indigo-300 flex items-center gap-2">
                <Layers className="w-5 h-5 text-indigo-400" />
                2. Progressive Riddle Levels ({levels.length})
              </h2>
              <p className="text-xs text-slate-500">Add 1 or more levels for this riddle. Players progress through them sequentially.</p>
            </div>

            <button
              type="button"
              onClick={handleAddLevel}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold transition-all shadow-md shadow-indigo-600/20 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Add Next Level
            </button>
          </div>

          <div className="space-y-6">
            {levels.map((lvl, index) => (
              <div 
                key={index}
                className="bg-slate-950/70 border border-slate-800 rounded-2xl p-5 md:p-6 space-y-5 relative shadow-lg"
              >
                {/* Level Title & Header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-sm">
                      #{lvl.levelNumber}
                    </span>
                    <h3 className="font-bold text-slate-200 text-base">
                      Level {lvl.levelNumber} Stage
                    </h3>
                  </div>

                  {levels.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLevel(index)}
                      className="p-1.5 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors text-xs flex items-center gap-1"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span className="hidden sm:inline">Delete Level</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Level Title
                    </label>
                    <input 
                      className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-1 focus:ring-indigo-500 outline-none"
                      value={lvl.title}
                      onChange={(e) => handleLevelChange(index, 'title', e.target.value)}
                      placeholder={`e.g. Level ${lvl.levelNumber}: Identify Suspicious Records`}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-400">
                      Base XP Points
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      </div>
                      <input 
                        type="number"
                        min="50"
                        step="50"
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                        value={lvl.points}
                        onChange={(e) => handleLevelChange(index, 'points', e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Level Instructions */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400">
                    Objective / Instructions for this Level
                  </label>
                  <textarea 
                    rows="2"
                    className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-200 text-sm focus:ring-1 focus:ring-indigo-500 outline-none resize-none"
                    value={lvl.instructions}
                    onChange={(e) => handleLevelChange(index, 'instructions', e.target.value)}
                    placeholder="Specific instructions or riddle prompt that the player must solve for this level..."
                    required
                  />
                </div>

                {/* Ground Truth Query */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-400 flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-rose-400" />
                    Correct Answer Query (Ground Truth SELECT)
                  </label>
                  <div className="h-44 rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                    <Editor
                      height="100%"
                      defaultLanguage="sql"
                      theme="vs-dark"
                      value={lvl.groundTruthQuery}
                      onChange={(val) => handleLevelChange(index, 'groundTruthQuery', val)}
                      options={{ minimap: { enabled: false }, fontSize: 13, padding: { top: 10 } }}
                    />
                  </div>
                </div>

                {/* Optional Custom Setup toggle */}
                <div className="pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer text-xs text-slate-400 hover:text-slate-300">
                    <input 
                      type="checkbox"
                      checked={lvl.hasCustomSetup}
                      onChange={(e) => handleLevelChange(index, 'hasCustomSetup', e.target.checked)}
                      className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-0"
                    />
                    <span>Use a unique/custom SQLite setup script for this specific level (optional)</span>
                  </label>

                  {lvl.hasCustomSetup && (
                    <div className="mt-3 h-48 rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                      <Editor
                        height="100%"
                        defaultLanguage="sql"
                        theme="vs-dark"
                        value={lvl.setupScript}
                        onChange={(val) => handleLevelChange(index, 'setupScript', val)}
                        options={{ minimap: { enabled: false }, fontSize: 13, padding: { top: 10 } }}
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              onClick={handleAddLevel}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 rounded-xl text-xs font-semibold transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Another Level (Level {levels.length + 1})
            </button>
          </div>
        </div>
        
        {/* Submit */}
        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-400">
            Publishing will make this quest with <span className="text-purple-400 font-bold">{levels.length} {levels.length === 1 ? 'level' : 'levels'}</span> available to all players immediately.
          </div>

          <button 
            disabled={loading}
            className="flex items-center justify-center gap-2 w-full sm:w-auto bg-purple-600 hover:bg-purple-500 disabled:opacity-50 px-8 py-3 rounded-xl text-white font-bold transition-all shadow-lg shadow-purple-500/20"
          >
            <Send className="w-4 h-4" /> 
            {loading ? 'Publishing Quest...' : 'Publish Quest with All Levels'}
          </button>
        </div>
      </form>
    </div>
  );
}
