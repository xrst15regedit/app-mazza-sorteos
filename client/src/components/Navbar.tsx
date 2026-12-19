import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift,
  Grid,
  History,
  Menu,
  Moon,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { MazzaLogo } from './Logo';
import { applyTheme, getInitialTheme, ThemeMode } from '../utils/api';

export const Navbar: React.FC = () => {
  const [appsOpen, setAppsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAppsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <>
      <header className="ms-navbar">
        <div className="ms-navbar-inner">
          <div className="ms-navbar-left">
            <Link
              to="/es/amigo-secreto-online"
              className="ms-brand-link"
              aria-label="MazzaSorteos Inicio"
            >
              <MazzaLogo showText size="sm" />
            </Link>

            <div className="ms-apps-trigger" ref={dropdownRef}>
              <button
                type="button"
                className="ms-apps-btn"
                onClick={() => setAppsOpen((v) => !v)}
                aria-expanded={appsOpen}
              >
                <Grid size={15} />
                <span>Herramientas</span>
              </button>

              {appsOpen && (
                <div className="ms-apps-dropdown">
                  <Link
                    to="/es/amigo-secreto-online"
                    className="ms-apps-item"
                    onClick={() => setAppsOpen(false)}
                  >
                    <span className="ms-apps-icon">
                      <Gift size={18} />
                    </span>
                    <span>
                      <span className="ms-apps-item-title">Amigo Secreto Online</span>
                      <span className="ms-apps-item-desc">
                        Intercambio inteligente por WhatsApp o QR
                      </span>
                    </span>
                  </Link>

                  <Link
                    to="/ruleta"
                    className="ms-apps-item"
                    onClick={() => setAppsOpen(false)}
                  >
                    <span className="ms-apps-icon">
                      <Sparkles size={18} />
                    </span>
                    <span>
                      <span className="ms-apps-item-title">Ruleta Interactiva</span>
                      <span className="ms-apps-item-desc">
                        Gira la ruleta y elige ganadores en vivo
                      </span>
                    </span>
                  </Link>

                  <Link
                    to="/sorteo-rapido"
                    className="ms-apps-item"
                    onClick={() => setAppsOpen(false)}
                  >
                    <span className="ms-apps-icon">
                      <Trophy size={18} />
                    </span>
                    <span>
                      <span className="ms-apps-item-title">Sorteo Rápido de Premios</span>
                      <span className="ms-apps-item-desc">
                        Elige 1 o varios ganadores con cuenta regresiva
                      </span>
                    </span>
                  </Link>

                  <Link
                    to="/mis-sorteos"
                    className="ms-apps-item"
                    onClick={() => setAppsOpen(false)}
                  >
                    <span className="ms-apps-icon">
                      <History size={18} />
                    </span>
                    <span>
                      <span className="ms-apps-item-title">Mis Sorteos Guardados</span>
                      <span className="ms-apps-item-desc">
                        Administra, desbloquea o repite tus sorteos
                      </span>
                    </span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="ms-navbar-right">
            <Link to="/es/amigo-secreto-online" className="ms-nav-link">
              Amigo Secreto
            </Link>
            <Link to="/ruleta" className="ms-nav-link">
              Ruleta
            </Link>
            <Link to="/sorteo-rapido" className="ms-nav-link">
              Sorteo Rápido
            </Link>
            <Link to="/mis-sorteos" className="ms-nav-link">
              Mis Sorteos
            </Link>

            <button
              type="button"
              className="ms-theme-toggle"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            >
              {theme === 'dark' ? <Sun size={16} color="#FBBF24" /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Claro' : 'Oscuro'}</span>
            </button>

            <button
              type="button"
              className="ms-hamburger"
              aria-label="Abrir menú"
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <nav className="ms-mobile-menu">
          <Link
            to="/es/amigo-secreto-online"
            className="ms-nav-link"
            style={{ display: 'block' }}
            onClick={() => setMobileOpen(false)}
          >
            Amigo Secreto Online
          </Link>
          <Link
            to="/ruleta"
            className="ms-nav-link"
            style={{ display: 'block' }}
            onClick={() => setMobileOpen(false)}
          >
            Ruleta Interactiva
          </Link>
          <Link
            to="/sorteo-rapido"
            className="ms-nav-link"
            style={{ display: 'block' }}
            onClick={() => setMobileOpen(false)}
          >
            Sorteo Rápido de Premios
          </Link>
          <Link
            to="/mis-sorteos"
            className="ms-nav-link"
            style={{ display: 'block' }}
            onClick={() => setMobileOpen(false)}
          >
            Mis Sorteos
          </Link>
        </nav>
      )}
    </>
  );
};
