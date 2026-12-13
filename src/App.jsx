import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./assets/Pages/Home";
import PostAJob from "./assets/Pages/PostAJob";
import FindAnArtist from "./assets/Pages/FindAnArtist";
import Login from "./assets/Pages/Login";
import Register from "./assets/Pages/Register";
import ForgetPassword from "./assets/Pages/ForgetPassword";
import ResetPassword from "./assets/Pages/ResetPassword";
import PageNotFound from "./assets/Pages/PageNotFound";
import ImageDetails from "./assets/Pages/ImageDetails";
import NavBar from "./assets/components/NavBar";
import ChatPage from "./assets/Pages/ChatPage";
import AddItme from "./assets/Pages/addItme";
import { AuthProvider } from "./context/AuthContext";
import Project from "./assets/Pages/Project";
import ProjectDetails from "./assets/Pages/ProjectDetails";
import Portfolio from "./assets/Pages/Portfolio";
import UserProfile from "./assets/Pages/UserProfile";

export default function App() {
  return (
    <AuthProvider>
      <div className="w-full min-h-screen flex flex-col text-slate-100">
        <Toaster 
          position="top-center" 
          toastOptions={{
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              border: '1px solid #334155',
              fontFamily: 'Arial, Helvetica, sans-serif',
            },
          }}
        />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<NavBar />}>
              <Route index element={<Home />} />
              <Route path="project" element={<Project/>} />
              <Route path="project/:id" element={<ProjectDetails />} />

              <Route path="user/:email" element={<UserProfile />} />
              <Route path="portfolio" element={<Portfolio/>} />
              <Route path="ImageDetails" element={<ImageDetails />} />
              <Route path="gallery/:id" element={<ImageDetails />} />
              <Route path="postAJob" element={<PostAJob />} />
              <Route path="findAnArtist" element={<FindAnArtist />} />
              <Route path="ChatPage" element={<ChatPage />} />
              <Route path="chat" element={<ChatPage />} />
              <Route path="addItme" element={<AddItme />} />
              <Route path="add-item" element={<AddItme />} />
            </Route>
            
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgetPassword />} />
            <Route path="forget-password" element={<ForgetPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="resetPassword" element={<ResetPassword />} />
            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </BrowserRouter>
      </div>
    </AuthProvider>
  );
}
