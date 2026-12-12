import { StrictMode, Suspense, lazy } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, Link } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LangProvider } from './lib/i18n';
import { Spinner, ToastProvider, Empty } from './components/ui';
import { Cursor } from './components/Cursor';
import './index.css';

// Lets CSS hide scroll-reveal content only when JS is running (it stays visible otherwise).
document.documentElement.classList.add('js');

const Landing = lazy(() => import('./pages/Landing'));
const CustomerApp = lazy(() => import('./pages/customer/CustomerApp'));
const Kitchen = lazy(() => import('./pages/Kitchen'));
const Staff = lazy(() => import('./pages/Staff'));
const Admin = lazy(() => import('./pages/Admin'));
const Receipt = lazy(() => import('./pages/Receipt'));
const Review = lazy(() => import('./pages/Review'));
const PayScan = lazy(() => import('./pages/PayScan'));
const DemoSplit = lazy(() => import('./pages/DemoSplit'));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 1500, retry: 1, refetchOnWindowFocus: true } },
});

function Fallback() {
  return <div className="grid min-h-dvh place-items-center text-saffron-deep"><Spinner className="size-8" /></div>;
}

function NotFound() {
  return (
    <div className="paper grid min-h-dvh place-items-center">
      <Empty icon={<UtensilsCrossed />} title="This page isn’t on the menu" sub="Head back to the start to try the demo.">
        <Link to="/" className="btn btn-primary">Go to the start</Link>
      </Empty>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<Fallback />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/demo" element={<DemoSplit />} />
                <Route path="/t/:tableId" element={<CustomerApp />} />
                <Route path="/kitchen" element={<Kitchen />} />
                <Route path="/staff" element={<Staff />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/receipt/:sessionId" element={<Receipt />} />
                <Route path="/review/:sessionId" element={<Review />} />
                <Route path="/pay/:partId" element={<PayScan />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
          <Cursor />
        </ToastProvider>
      </LangProvider>
    </QueryClientProvider>
  </StrictMode>,
);
