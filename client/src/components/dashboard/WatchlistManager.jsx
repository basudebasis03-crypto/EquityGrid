import React, { useState } from 'react';
import { BookmarkPlus, FolderPlus, Trash2 } from 'lucide-react';
import { watchlistApi } from '../../services/endpoints.js';

export const WatchlistManager = ({ watchlists = [], onRefresh, onSelectTicker }) => {
  const [name, setName] = useState('');
  const [symbolInput, setSymbolInput] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await watchlistApi.create({ name: name.trim() });
      setName('');
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddSymbol = async (watchlistId) => {
    if (!symbolInput.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      await watchlistApi.addItem(watchlistId, { symbol: symbolInput.trim().toUpperCase() });
      setSymbolInput('');
      await onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveItem = async (watchlistId, itemId) => {
    try {
      await watchlistApi.removeItem(watchlistId, itemId);
      await onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Custom Watchlists</h3>
          <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Create multiple watchlists to track US, European, and Indian stocks.
          </p>
        </div>

        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="New watchlist name..."
            className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-3.5 py-1.5 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0284C7]"
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="btn-bubble btn-bubble-cyan px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create</span>
          </button>
        </form>
      </div>

      {error && (
        <div className="text-xs text-[#0F172A] dark:text-[#F1F5F9] bg-monochrome-hatch border border-dashed border-[#0284C7] rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {watchlists.length === 0 ? (
        <div className="text-xs text-[#475569] dark:text-[#94A3B8] bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl p-4">
          No watchlists created yet. Create a watchlist above or click Watchlist on any stock chart.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {watchlists.map((wl) => (
            <div
              key={wl.id}
              className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">{wl.name}</h4>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={symbolInput}
                    onChange={(e) => setSymbolInput(e.target.value)}
                    placeholder="Add ticker"
                    className="w-24 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-full px-2.5 py-1 text-[11px] uppercase"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddSymbol(wl.id)}
                    aria-label="Add ticker to watchlist"
                    className="btn-bubble p-1.5 bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  </button>
                </div>
              </div>

              {wl.items?.length ? (
                <div className="flex flex-col gap-1.5">
                  {wl.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between bg-[#FFFFFF] dark:bg-[#0B1221] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3 py-2 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTicker?.(item.stock?.symbol)}
                        className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:text-[#0284C7] cursor-pointer"
                      >
                        {item.stock?.symbol} · {item.stock?.company?.name || item.stock?.exchange}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(wl.id, item.id)}
                        aria-label="Remove item"
                        className="text-[#475569] hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">Empty watchlist. Add a ticker like AAPL or TCS.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
