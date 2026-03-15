import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/context/ThemeContext";
import FloatingKidAvatar from "@/components/FloatingKidAvatar";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 30, // 30 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout({ children }) {
  return (
    <>
      {/*
        NOTE: This is a Vite/React app rendered inside an existing document.
        We must NOT render <html>/<head>/<body> tags here.
      */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            :root {
              --bg-color: #ebe9e4;
              --neu-shadow-light: #ffffff;
              --neu-shadow-dark: #d1cfc9;
              --text-primary: #6b6560;
              --text-secondary: #7a736d;
              --accent-color: #7a736d;
            }
            body {
              background-color: var(--bg-color);
              color: var(--text-primary);
              transition: background-color 1s ease, color 1s ease;
            }
            .neu-flat {
              background: var(--bg-color);
              box-shadow: 8px 8px 16px var(--neu-shadow-dark), -8px -8px 16px var(--neu-shadow-light);
              border-radius: 1.5rem;
              border: none;
              transition: all 1s ease;
            }
            .neu-pressed {
              background: var(--bg-color);
              box-shadow: inset 6px 6px 12px var(--neu-shadow-dark), inset -6px -6px 12px var(--neu-shadow-light);
              border-radius: 1.5rem;
              border: none;
              transition: all 1s ease;
            }
            .neu-btn {
              background: var(--bg-color);
              box-shadow: 6px 6px 12px var(--neu-shadow-dark), -6px -6px 12px var(--neu-shadow-light);
              color: var(--text-secondary);
              transition: all 0.2s ease;
              border-radius: 9999px;
              font-weight: 600;
              border: none;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              transition: all 1s ease, transform 0.2s ease;
            }
            .neu-btn:hover:not(:disabled) {
              transform: translateY(-2px);
              box-shadow: 9px 9px 18px var(--neu-shadow-dark), -9px -9px 18px var(--neu-shadow-light);
              color: var(--text-primary);
            }
            .neu-btn:active:not(:disabled) {
              transform: translateY(0);
              box-shadow: inset 4px 4px 8px var(--neu-shadow-dark), inset -4px -4px 8px var(--neu-shadow-light);
            }
            .neu-btn:disabled {
              opacity: 0.5;
              cursor: not-allowed;
              box-shadow: 4px 4px 8px var(--neu-shadow-dark), -4px -4px 8px var(--neu-shadow-light);
              background: var(--bg-color);
            }
            .neu-icon-btn {
              display: flex;
              align-items: center;
              justify-content: center;
              background: var(--bg-color);
              box-shadow: 5px 5px 10px var(--neu-shadow-dark), -5px -5px 10px var(--neu-shadow-light);
              border-radius: 50%;
              color: var(--text-secondary);
              transition: all 1s ease, transform 0.2s ease;
              border: none;
            }
            .neu-icon-btn:hover {
              transform: scale(1.05);
              color: var(--text-primary);
            }
            .neu-icon-btn:active {
              box-shadow: inset 3px 3px 6px var(--neu-shadow-dark), inset -3px -3px 6px var(--neu-shadow-light);
            }
            .neu-input {
              background: var(--bg-color);
              box-shadow: inset 5px 5px 10px var(--neu-shadow-dark), inset -5px -5px 10px var(--neu-shadow-light);
              border-radius: 1rem;
              border: none;
              padding: 1rem;
              color: var(--text-primary);
              width: 100%;
              outline: none;
              transition: box-shadow 0.2s ease, background-color 1s ease;
            }
            .neu-input::placeholder {
              color: var(--text-secondary);
              opacity: 0.7;
            }
            .neu-input:focus {
              box-shadow: inset 6px 6px 12px var(--neu-shadow-dark), inset -6px -6px 12px var(--neu-shadow-light);
            }

            @keyframes avatarBob {
              0%, 100% { transform: translateY(0px); }
              50% { transform: translateY(-8px); }
            }
            @keyframes avatarSparkle {
              0%, 100% { opacity: 0; transform: scale(0.5); }
              50% { opacity: 1; transform: scale(1.2); }
            }
            @keyframes avatarWingShimmer {
              0%, 100% { opacity: 0.3; transform: rotate(0deg); }
              50% { opacity: 0.6; transform: rotate(180deg); }
            }
            @keyframes avatarShadow {
              0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.08; }
              50% { transform: translateX(-50%) scale(0.7); opacity: 0.04; }
            }
            @keyframes avatarGlow {
              0%, 100% { opacity: 0.6; transform: scale(1); }
              50% { opacity: 1; transform: scale(1.08); }
            }
            @keyframes companionRingPulse {
              0%, 100% { transform: scale(1); opacity: 0.8; }
              50% { transform: scale(1.15); opacity: 0.3; }
            }
            @keyframes companionWave {
              0%, 100% { height: 4px; }
              50% { height: 12px; }
            }
            @keyframes companionActionPulse {
              0%, 100% { opacity: 1; transform: scale(1); }
              50% { opacity: 0.7; transform: scale(1.03); }
            }
          `,
        }}
      />

      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          {children}
          <FloatingKidAvatar />
        </ThemeProvider>
      </QueryClientProvider>
    </>
  );
}
