  import { Toaster } from "@/components/ui/toaster";
  import { Toaster as Sonner } from "@/components/ui/sonner";
  import { TooltipProvider } from "@/components/ui/tooltip";
  import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
  import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
  import DashboardPage from "./pages/DashboardPage";
  import JobsPage from "./pages/JobsPage";
  import CandidatesPage from "./pages/CandidatesPage";
  import UploadPage from "./pages/UploadPage";
  import EvaluationsPage from "./pages/EvaluationsPage";
  import InterviewsPage from "./pages/InterviewsPage";
  import NotFound from "./pages/NotFound";
  // import InterviewRoom from "./ai-interview-room/pages/InterviewRoom";

  const queryClient = new QueryClient();

  const App = () => (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/jobs" element={<JobsPage />} />
            <Route path="/candidates" element={<CandidatesPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/evaluations" element={<EvaluationsPage />} />
            <Route path="/interviews" element={<InterviewsPage />} />
            {/* <Route path="/ai-interview" element={<InterviewRoom />} /> */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );

  export default App;
