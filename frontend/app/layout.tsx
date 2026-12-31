import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Poppins } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import QueryProvider from '../providers/query-provider';
import { ServiceWorkerRegister } from '../components/performance/service-worker-register';
import { BrowserErrorGuard } from '../components/performance/browser-error-guard';
import { AuthProvider } from '../lib/auth-context';
import { TopNav } from '../components/layout/top-nav';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const poppins = Poppins({ subsets: ['latin'], weight: '600', variable: '--font-display' });
// Utilisée seulement dans l'admin : pas de préchargement sur les pages candidat.
const jetBrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', preload: false });

export const metadata: Metadata = {
  title: 'KASH, ton bilan professionnel',
  description:
    'Un bilan en quatre étapes pour connaître tes forces : attitude, connaissances, entretien et compétences.',
};

export const viewport: Viewport = { themeColor: '#1E3A8A' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${inter.variable} ${poppins.variable} ${jetBrains.variable}`}>
      <body>
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-3"
        >
          Aller au contenu
        </a>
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
            <TopNav />
            <div id="contenu" tabIndex={-1} className="outline-none">
              {children}
            </div>
            <BrowserErrorGuard />
          </AuthProvider>
        </QueryProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
