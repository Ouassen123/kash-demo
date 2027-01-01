import type { Metadata } from 'next';
import { Space_Grotesk, JetBrains_Mono } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import QueryProvider from '../providers/query-provider';
import { ServiceWorkerRegister } from '../components/performance/service-worker-register';
import { BrowserErrorGuard } from '../components/performance/browser-error-guard';
import { AuthProvider } from '../lib/auth-context';
import { TopNav } from '../components/layout/top-nav';
import { CloudBackdrop } from '../components/layout/cloud-backdrop';
import { AssistantPopup } from '../components/onboarding/assistant-popup';

const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-sans' });
const jetBrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' });

export const metadata: Metadata = {
  title: 'KASH Intelligence Platform',
  description: 'Career intelligence scoring and insights across Knowledge, Attitude, Skills, and Holistic Intelligence.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${jetBrains.variable}`}>
      <body className="bg-[#f4f6fa] text-slate-900 antialiased">
        <Script id="suppress-metamask-extension-error" strategy="beforeInteractive">
          {`(function () {
  try {
    var message = 'Failed to connect to MetaMask';
    window.addEventListener('error', function (event) {
      try {
        var eventMessage = event && event.message ? String(event.message) : '';
        var filename = event && event.filename ? String(event.filename) : '';
        if (eventMessage.indexOf(message) !== -1 || filename.indexOf('chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn') !== -1) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      } catch (_) {}
    }, true);
    window.addEventListener('unhandledrejection', function (event) {
      try {
        var reason = event && event.reason;
        var reasonMessage = typeof reason === 'string' ? reason : reason && reason.message ? String(reason.message) : '';
        if (reasonMessage.indexOf(message) !== -1) {
          event.preventDefault();
        }
      } catch (_) {}
    });
  } catch (_) {}
})();`}
        </Script>
        <QueryProvider>
          <AuthProvider>
            <div className="min-h-screen">
              <CloudBackdrop />
              <TopNav />
              {children}
              <AssistantPopup />
              <BrowserErrorGuard />
            </div>
          </AuthProvider>
        </QueryProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
