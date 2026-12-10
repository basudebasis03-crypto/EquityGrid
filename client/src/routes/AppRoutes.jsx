import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/navigation/ProtectedRoute.jsx';
import { About } from '../pages/About.jsx';
import { AIResearch } from '../pages/AIResearch.jsx';
import { Dashboard } from '../pages/Dashboard.jsx';
import { ForgotPassword } from '../pages/ForgotPassword.jsx';
import { Home } from '../pages/Home.jsx';
import { Legal } from '../pages/Legal.jsx';
import { Login } from '../pages/Login.jsx';
import { MarketResearch } from '../pages/MarketResearch.jsx';
import { News } from '../pages/News.jsx';
import { NewsDetail } from '../pages/NewsDetail.jsx';
import { Profile } from '../pages/Profile.jsx';
import { Register } from '../pages/Register.jsx';
import { ResetPassword } from '../pages/ResetPassword.jsx';
import { Settings } from '../pages/Settings.jsx';
import { VerifyEmail } from '../pages/VerifyEmail.jsx';

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/legal" element={<Legal />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      <Route
        path="/news"
        element={
          <ProtectedRoute redirectLabel="Latest Market News">
            <News />
          </ProtectedRoute>
        }
      />
      <Route
        path="/news/:id"
        element={
          <ProtectedRoute redirectLabel="Detailed News Research">
            <NewsDetail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/research"
        element={
          <ProtectedRoute redirectLabel="Market Research">
            <MarketResearch />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ai-research"
        element={
          <ProtectedRoute redirectLabel="AI Research Chat">
            <AIResearch />
          </ProtectedRoute>
        }
      />
      <Route path="/chat" element={<Navigate to="/ai-research" replace />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute redirectLabel="Researcher Dashboard">
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute redirectLabel="Profile">
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute redirectLabel="Settings">
            <Settings />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
