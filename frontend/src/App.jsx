import React from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router";
import AuthPage from "./pages/AuthPage";
import Profile from "./pages/Profile";
import Layout from "./components/Layout";
import { Provider } from "react-redux";
import store from "./app/store";
import Feed from "./pages/Feed";
import Settings from "./pages/Settings";
import ResetPassword from "./components/ResetPassword";
import DeleteAccount from "./components/DeleteAccount";
import EditProfile from "./components/EditProfile";
import MyNetwork from "./pages/MyNetwork";
import MyRequests from "./pages/MyRequests";
import Chat from "./pages/Chat";

const App = () => {
  return (
    <>
      <Provider store={store}>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<AuthPage key="login" />} />
            <Route path="/signup" element={<AuthPage key="signup" signup />} />
            <Route element={<Layout />}>
              <Route path="/" element={<Feed />} />
              <Route path="/feed" element={<Feed />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/delete-account" element={<DeleteAccount />} />
              <Route path="/profile/edit" element={<EditProfile />} />
              <Route path="/network" element={<MyNetwork />} />
              <Route path="/chat/:peer?" element={<Chat />} />
              <Route path="/requests" element={<MyRequests />} />
            </Route>
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </Provider>
    </>
  );
};

export default App;
