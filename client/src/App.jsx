import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AmbientBackdrop } from './components/common/AmbientBackdrop.jsx';
import { Footer } from './components/navigation/Footer.jsx';
import { Navbar } from './components/navigation/Navbar.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeCurrencyProvider } from './context/ThemeCurrencyContext.jsx';
import { AppRoutes } from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeCurrencyProvider>
        <AuthProvider>
          <div className="relative min-h-screen flex flex-col text-[#0F172A] dark:text-[#F1F5F9]">
            <AmbientBackdrop />
            <div className="relative z-10 min-h-screen flex flex-col">
              <Navbar />
              <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-7 sm:py-9 flex flex-col">
                <AppRoutes />
              </main>
              <Footer />
            </div>
          </div>
        </AuthProvider>
      </ThemeCurrencyProvider>
    </BrowserRouter>
  );
}
