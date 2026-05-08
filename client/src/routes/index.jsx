// src/routes/index.jsx
import Home from "../pages/Home";
import Settings from "../pages/Settings";
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../components/AuthProvider';
import { ChatProvider } from '../components/ChatProvider';
import ProtectedRoute from '../components/ProtectedRoute';
import Layout from '../components/Layout';

import Login from '../pages/Login';
import Register from '../pages/Register';
import Chat from '../pages/Chat';
import AdminDashboard from '../pages/AdminDashboard';
import NodeManagement from '../pages/NodeManagement';
import TemplateManagement from '../pages/TemplateManagement';
import JobViewer from '../pages/JobViewer';

import Users from '../pages/admin/Users';
import KnowledgeEntities from '../pages/admin/Knowledge/Entities';
import KnowledgeDocuments from '../pages/admin/Knowledge/Documents';
import KnowledgeUpload from '../pages/admin/Knowledge/Upload';

const AppRoutes = () => (
  <BrowserRouter>
    <AuthProvider>
      <ChatProvider>
        <Routes>
          <Route element={<Layout />}>
          {/* Public routes */}
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/settings" element={<Settings />} />

          {/* Protected user routes */}
          <Route element={<ProtectedRoute allowedRoles={["USER"]} />}>
            <Route path="/chat" element={<Chat />} />
          </Route>

          {/* Protected admin routes */}
          <Route element={<ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]} />}>
            <Route path="/admin" element={<AdminDashboard />}>
              <Route path="nodes" element={<NodeManagement />} />
              <Route path="templates" element={<TemplateManagement />} />
              <Route path="users" element={<Users />} />
              <Route path="knowledge" element={<KnowledgeEntities />} />
              <Route path="knowledge/documents" element={<KnowledgeDocuments />} />
              <Route path="knowledge/upload" element={<KnowledgeUpload />} />
            </Route>
          </Route>

          {/* Catch‑all */}
          <Route path="*" element={
            <div className="flex-1 flex items-center justify-center">
              <h2 className="text-2xl font-bold text-gray-500">404 – Page not found</h2>
            </div>
          } />
        </Route>
        </Routes>
      </ChatProvider>
    </AuthProvider>
  </BrowserRouter>
);

export default AppRoutes;
