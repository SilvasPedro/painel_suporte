/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { THEMES } from '../constants/themeConstants';
import { DEPTH_STORAGE_KEY, normalizeDepth, readSavedDepth, applyDepth } from '../utils/depthMode';
import { FONT_STORAGE_KEY, normalizeFont, readSavedFont, applyFont } from '../utils/fontMode';

export { THEMES };

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('hubdesk_theme');
      if (saved && (saved === 'light' || saved === 'warm' || saved === 'dark')) {
        return saved;
      }
    } catch {
      // Ignora erro de acesso a localStorage
    }
    return 'light';
  });

  const applyThemeToDOM = (newTheme) => {
    const root = document.documentElement;
    const body = document.body;

    // Atualiza atributos data-theme
    root.setAttribute('data-theme', newTheme);
    if (body) {
      body.setAttribute('data-theme', newTheme);
    }

    // Gerencia classes CSS auxiliares
    root.classList.remove('theme-light', 'theme-warm', 'theme-dark', 'dark');
    root.classList.add(`theme-${newTheme}`);
    if (newTheme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.style.colorScheme = 'light';
    }
  };

  useEffect(() => {
    applyThemeToDOM(theme);
    try {
      localStorage.setItem('hubdesk_theme', theme);
    } catch {
      // Ignora erro ao salvar no localStorage
    }
  }, [theme]);

  // Profundidade visual: ícones e botões em 3D ou flat
  const [depth, setDepthState] = useState(readSavedDepth);

  useEffect(() => {
    applyDepth(depth);
    try {
      localStorage.setItem(DEPTH_STORAGE_KEY, depth);
    } catch {
      // Ignora erro ao salvar no localStorage
    }
  }, [depth]);

  const setDepth = (value) => setDepthState(normalizeDepth(value));

  // Fonte do sistema (New Science, Montserrat, Inter, Nunito)
  const [font, setFontState] = useState(readSavedFont);

  useEffect(() => {
    applyFont(font);
    try {
      localStorage.setItem(FONT_STORAGE_KEY, font);
    } catch {
      // Ignora erro ao salvar no localStorage
    }
  }, [font]);

  const setFont = (value) => setFontState(normalizeFont(value));

  const setTheme = (newTheme) => {
    if (newTheme === 'light' || newTheme === 'warm' || newTheme === 'dark') {
      setThemeState(newTheme);
    }
  };

  const toggleTheme = () => {
    setThemeState((prev) => {
      if (prev === 'light') return 'warm';
      if (prev === 'warm') return 'dark';
      return 'light';
    });
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        depth,
        setDepth,
        font,
        setFont,
        isFlat: depth === 'flat',
        isDark: theme === 'dark',
        isWarm: theme === 'warm',
        isLight: theme === 'light',
        themeConfig: THEMES[theme],
        allThemes: THEMES
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme deve ser utilizado dentro de um ThemeProvider');
  }
  return context;
};
