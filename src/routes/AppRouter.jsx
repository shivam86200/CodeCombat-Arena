import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import ProtectedRoute from '../components/ProtectedRoute';

import Login        from '../pages/Login';
import Register     from '../pages/Register';
import ForgotPassword from '../pages/ForgotPassword';
import Dashboard    from '../pages/Dashboard';
import Leaderboard  from '../pages/Leaderboard';
import Match        from '../pages/Match';
import PracticeMatch from '../pages/PracticeMatch';
import PracticeArena from '../pages/PracticeArena';
import PracticeResult from '../pages/PracticeResult';
import Tournament   from '../pages/Tournament';
import TournamentDetails from '../pages/TournamentDetails';
import TournamentPlay from '../pages/TournamentPlay';
import Ledger       from '../pages/Ledger';

const AppRouter = () => (
  <Layout>
    <Routes>
      {/* Public */}
      <Route path="/"          element={<Navigate to="/dashboard" replace />} />
      <Route path="/login"     element={<Login />} />
      <Route path="/register"  element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected */}
      <Route path="/dashboard"    element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/leaderboard"  element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
      
      {/* Practice Match System (Solo Practice) */}
      <Route path="/practice"     element={<ProtectedRoute><PracticeMatch /></ProtectedRoute>} />
      <Route path="/practice/session/:id" element={<ProtectedRoute><PracticeArena /></ProtectedRoute>} />
      <Route path="/practice/session/:id/result" element={<ProtectedRoute><PracticeResult /></ProtectedRoute>} />
      
      {/* Legacy /match/new redirects to /practice */}
      <Route path="/match/new"    element={<Navigate to="/practice" replace />} />
      <Route path="/match/:id"    element={<ProtectedRoute><Match /></ProtectedRoute>} />
      
      <Route path="/tournament"   element={<ProtectedRoute><Tournament /></ProtectedRoute>} />
      <Route path="/tournaments/:id" element={<ProtectedRoute><TournamentDetails /></ProtectedRoute>} />
      <Route path="/tournaments/:id/play" element={<ProtectedRoute><TournamentPlay /></ProtectedRoute>} />
      <Route path="/ledger"       element={<ProtectedRoute><Ledger /></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </Layout>
);

export default AppRouter;
