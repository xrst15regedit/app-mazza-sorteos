import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { JoinPage } from './pages/JoinPage';
import { AdminPage } from './pages/AdminPage';
import { MyDrawsPage } from './pages/MyDrawsPage';
import { WheelPage } from './pages/WheelPage';
import { QuickDrawPage } from './pages/QuickDrawPage';

export const App: React.FC = () => {
  useEffect(() => {
    const timer = window.setInterval(() => {
      fetch('/api/health?client=1').catch(() => {});
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/es/amigo-secreto-online" replace />} />
        <Route path="/es/amigo-secreto-online" element={<HomePage />} />
        <Route path="/es/amigo-secreto-online/:code/join" element={<JoinPage />} />
        <Route path="/es/amigo-secreto-online/:code/p/:participantToken" element={<JoinPage />} />
        <Route
          path="/es/amigo-secreto-online/:code/admin/:adminToken"
          element={<AdminPage />}
        />
        <Route path="/mis-sorteos" element={<MyDrawsPage />} />
        <Route path="/ruleta" element={<WheelPage />} />
        <Route path="/sorteo-rapido" element={<QuickDrawPage />} />
        <Route path="*" element={<Navigate to="/es/amigo-secreto-online" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
