import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { ToastProvider } from "./components/Toast";
import { Landing } from "./pages/Landing";
import { Chat } from "./pages/Chat";
import { Documents } from "./pages/Documents";
import { Evaluation } from "./pages/Evaluation";
import { Admin } from "./pages/Admin";

function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex bg-[#f7f7fb] dark:bg-[#0a0a12]">
      <Sidebar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

function App() {
  useEffect(() => {
    const dark = localStorage.getItem("theme") !== "light";
    document.documentElement.classList.toggle("dark", dark);
  }, []);

  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route
            path="/chat"
            element={
              <DashboardLayout>
                <Chat />
              </DashboardLayout>
            }
          />
          <Route
            path="/documents"
            element={
              <DashboardLayout>
                <Documents />
              </DashboardLayout>
            }
          />
          <Route
            path="/evaluation"
            element={
              <DashboardLayout>
                <Evaluation />
              </DashboardLayout>
            }
          />
          <Route
            path="/admin"
            element={
              <DashboardLayout>
                <Admin />
              </DashboardLayout>
            }
          />
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
}

export default App;
