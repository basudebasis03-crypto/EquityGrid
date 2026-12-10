import React, { useState } from 'react';
import { KeyRound, Loader2, Trash2, UserCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';
import { authApi } from '../services/endpoints.js';

export const Profile = () => {
  const { user, updateProfile, setUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [experienceLevel, setExperienceLevel] = useState(user?.experienceLevel || 'BEGINNER');
  const [country, setCountry] = useState(user?.country || 'US');
  const [profileMsg, setProfileMsg] = useState(null);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setProfileMsg(null);
    try {
      await updateProfile({ fullName, bio, experienceLevel, country });
      setProfileMsg('Profile saved.');
    } catch (err) {
      setProfileMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setPwMsg('Password updated. Please sign in again.');
      setUser(null);
      navigate('/login');
    } catch (err) {
      setPwMsg(err.message);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await authApi.deleteAccount();
      setUser(null);
      navigate('/');
    } catch (err) {
      setProfileMsg(err.message);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full flex flex-col gap-6">
      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#0284C7] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#040711] font-pixel text-sm flex items-center justify-center">
            {user?.initials}
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">Researcher Profile</h1>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              {user?.email} · {user?.emailVerified ? 'Verified Email' : 'Unverified Email'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Country / Region</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
              >
                <option value="US">United States (US)</option>
                <option value="IN">India (IN)</option>
                <option value="DE">Germany / EU</option>
                <option value="GB">United Kingdom (UK)</option>
                <option value="JP">Japan (JP)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Research Experience Level</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
            >
              <option value="BEGINNER">Beginner (Plain-English guided learning)</option>
              <option value="INTERMEDIATE">Intermediate (Margins, FCF &amp; valuation ratios)</option>
              <option value="ADVANCED">Advanced (XBRL, capital allocation &amp; factor risks)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Bio / Research Focus</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Sectors or markets you follow..."
              className="w-full bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
            />
          </div>

          {profileMsg && <p className="text-xs text-[#0284C7] dark:text-[#38BDF8]">{profileMsg}</p>}

          <button
            type="submit"
            disabled={saving}
            className="btn-bubble btn-bubble-cyan self-start px-5 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserCheck className="w-3.5 h-3.5" />}
            <span>Save Profile</span>
          </button>
        </form>
      </div>

      <div className="eg-glass-card border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-2xl p-6 flex flex-col gap-4">
        <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" />
          <span>Change Password</span>
        </h2>
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
          />
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="bg-[#F4F7FB] dark:bg-[#050914] border border-[#CBD5E1] dark:border-[#1E2E4D] rounded-xl px-3.5 py-2 text-sm"
          />
          {pwMsg && <p className="sm:col-span-2 text-xs text-[#0284C7]">{pwMsg}</p>}
          <button
            type="submit"
            className="btn-bubble sm:col-span-2 justify-self-start px-5 py-2 bg-[#0F172A] dark:bg-[#38BDF8] text-[#FFFFFF] dark:text-[#050914] text-xs font-semibold cursor-pointer"
          >
            Update Password
          </button>
        </form>
      </div>

      <div className="eg-glass-card border border-dashed border-[#94A3B8] dark:border-[#334155] rounded-2xl p-6 flex flex-col gap-3">
        <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">Danger Zone</h2>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
          Deleting your account revokes all sessions and anonymizes personal profile credentials.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="btn-bubble self-start px-4 py-2 border border-red-500/60 text-red-500 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="btn-bubble px-4 py-2 bg-red-600 text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Permanent Deletion
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="btn-bubble px-4 py-2 border border-[#CBD5E1] dark:border-[#1E2E4D] text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
