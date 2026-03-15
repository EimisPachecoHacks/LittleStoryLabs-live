"use client";

import { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [time, setTime] = useState(new Date());
  const [manualHour, setManualHour] = useState(null);
  const [theme, setTheme] = useState({
    name: "day",
    bg: "https://raw.createusercontent.com/88c915ba-f4e4-4433-942c-52fde9e04ee8/",
    clock:
      "https://raw.createusercontent.com/0c5fb2b5-9db0-4cfd-8d46-e1fdae502ac8/",
    decoration:
      "https://raw.createusercontent.com/1b4863cb-cdf2-412b-a4b4-2a8100924a10/",
    primaryText: "#4a5f7a",
    secondaryText: "#7a9ab5",
    accent: "#7a9ab5",
    handColor: "#4a5f7a",
    secondHand: "#e06c75",
    cardBg: "rgba(255, 255, 255, 0.5)",
    cardBorder: "rgba(255, 255, 255, 0.8)",
    css: {
      "--bg-color": "#ebe9e4",
      "--neu-shadow-light": "#ffffff",
      "--neu-shadow-dark": "#d1cfc9",
      "--text-primary": "#4a5f7a",
      "--text-secondary": "#7a9ab5",
      "--accent-color": "#7a9ab5",
    },
  });

  useEffect(() => {
    const updateTimeAndTheme = () => {
      const now = new Date();
      if (manualHour !== null) {
        now.setHours(manualHour);
      }
      setTime(now);

      const hour = now.getHours();

      // Determine theme based on hour
      // Sunrise: 6-9 AM
      // Day: 9 AM - 5 PM (9-17)
      // Sunset: 5-8 PM (17-20)
      // Night: 8 PM - 6 AM (20-6)

      let newTheme = {};

      if (hour >= 6 && hour < 9) {
        // Sunrise — warm golden morning
        newTheme = {
          name: "sunrise",
          decoration:
            "https://raw.createusercontent.com/72163ab3-dd1a-492b-8802-717b9cf7516b/",
          bg: "https://raw.createusercontent.com/b03caf92-4cf8-457d-99d4-768b96b464b9/",
          clock:
            "https://raw.createusercontent.com/8516c3c5-218a-4c0b-af04-953357168dee/",
          primaryText: "#6b4f2e", // Warm brown
          secondaryText: "#a07850", // Golden brown
          accent: "#e8a44a", // Golden amber
          handColor: "#5a3f20",
          secondHand: "#e87c5a",
          cardBg: "rgba(255, 248, 235, 0.6)",
          cardBorder: "rgba(255, 235, 200, 0.8)",
          css: {
            "--bg-color": "#fdf6ea", // Warm cream
            "--neu-shadow-light": "#ffffff",
            "--neu-shadow-dark": "#e8dcc8",
            "--text-primary": "#6b4f2e",
            "--text-secondary": "#a07850",
            "--accent-color": "#e8a44a",
          },
        };
      } else if (hour >= 17 && hour < 20) {
        // Sunset — warm peach & purple
        newTheme = {
          name: "sunset",
          decoration:
            "https://raw.createusercontent.com/5b275a6e-0a14-4f8d-8817-a9b9cd51fe4f/",
          bg: "https://raw.createusercontent.com/e3b99a7a-8232-473d-b77e-52250f67ae18/",
          clock:
            "https://raw.createusercontent.com/2a4197a2-258a-4a9e-b9f8-5dfdb2dcbe86/",
          primaryText: "#5c4b6e",
          secondaryText: "#8f6a96",
          accent: "#dfa895",
          handColor: "#4a3b52",
          secondHand: "#ff9e64",
          cardBg: "rgba(255, 240, 230, 0.6)",
          cardBorder: "rgba(255, 220, 200, 0.8)",
          css: {
            "--bg-color": "#fdf2e9",
            "--neu-shadow-light": "#ffffff",
            "--neu-shadow-dark": "#e6d6c8",
            "--text-primary": "#5c4b6e",
            "--text-secondary": "#8f6a96",
            "--accent-color": "#dfa895",
          },
        };
      } else if (hour >= 9 && hour < 17) {
        // Day
        newTheme = {
          name: "day",
          decoration:
            "https://raw.createusercontent.com/1b4863cb-cdf2-412b-a4b4-2a8100924a10/",
          bg: "https://raw.createusercontent.com/88c915ba-f4e4-4433-942c-52fde9e04ee8/",
          clock:
            "https://raw.createusercontent.com/0c5fb2b5-9db0-4cfd-8d46-e1fdae502ac8/",
          primaryText: "#4a6f5a",
          secondaryText: "#7aa88f",
          accent: "#f2d06b",
          handColor: "#3a5f4a",
          secondHand: "#ff6b6b",
          cardBg: "rgba(255, 255, 255, 0.6)",
          cardBorder: "rgba(255, 255, 255, 0.9)",
          css: {
            "--bg-color": "#ebe9e4",
            "--neu-shadow-light": "#ffffff",
            "--neu-shadow-dark": "#d1cfc9",
            "--text-primary": "#4a6f5a",
            "--text-secondary": "#7aa88f",
            "--accent-color": "#f2d06b",
          },
        };
      } else {
        // Night (Default)
        newTheme = {
          name: "night",
          decoration:
            "https://raw.createusercontent.com/3df7e55e-f71f-4784-a8b8-692fbbd80ccd/",
          bg: "https://raw.createusercontent.com/a3828a70-6ff5-43d5-9548-f90d60f1193d/",
          clock:
            "https://raw.createusercontent.com/dffd074c-71eb-4d45-b556-3822a4489eb1/",
          primaryText: "#4a5f7a",
          secondaryText: "#7a9ab5",
          accent: "#7a9ab5",
          handColor: "#4a5f7a",
          secondHand: "#9fbcd4",
          cardBg: "rgba(230, 240, 255, 0.5)",
          cardBorder: "rgba(200, 220, 255, 0.3)",
          css: {
            "--bg-color": "#e8f0f7",
            "--neu-shadow-light": "#ffffff",
            "--neu-shadow-dark": "#cfdce8",
            "--text-primary": "#4a5f7a",
            "--text-secondary": "#7a9ab5",
            "--accent-color": "#7a9ab5",
          },
        };
      }

      setTheme(newTheme);

      // Apply CSS variables
      if (typeof document !== "undefined") {
        Object.entries(newTheme.css).forEach(([key, value]) => {
          document.documentElement.style.setProperty(key, value);
        });
      }
    };

    updateTimeAndTheme();
    const timer = setInterval(updateTimeAndTheme, 1000);
    return () => clearInterval(timer);
  }, [manualHour]);

  return (
    <ThemeContext.Provider value={{ theme, time, manualHour, setManualHour }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
