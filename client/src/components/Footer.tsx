import React from 'react';
import { Link } from 'react-router-dom';
import { MazzaLogo } from './Logo';

export const Footer: React.FC = () => {
  return (
    <footer className="ms-footer">
      <div className="ms-footer-grid">
        <div>
          <div style={{ marginBottom: 14 }}>
            <MazzaLogo size="sm" />
          </div>
          <p style={{ margin: '0 0 10px', fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            MazzaSorteos es tu plataforma web inteligente para organizar intercambios de Amigo
            Secreto, ruletas en vivo y sorteos rápidos desde cualquier navegador o celular.
          </p>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Sin cuentas obligatorias, 100% gratuito, con sistema anti-trampas, listas de deseos y
            enlaces listos para WhatsApp.
          </p>
        </div>

        <div>
          <h4>Guía Rápida</h4>
          <ul>
            <li>
              <a href="/es/amigo-secreto-online#funciones">Funciones de MazzaSorteos</a>
            </li>
            <li>
              <a href="/es/amigo-secreto-online#como-funciona">¿Cómo organizar un sorteo?</a>
            </li>
            <li>
              <a href="/es/amigo-secreto-online#preguntas-frecuentes">Preguntas Frecuentes</a>
            </li>
          </ul>
        </div>

        <div>
          <h4>Suite de Sorteos</h4>
          <ul>
            <li>
              <Link to="/es/amigo-secreto-online">Amigo Secreto Online</Link>
            </li>
            <li>
              <Link to="/ruleta">Ruleta Interactiva de Nombres</Link>
            </li>
            <li>
              <Link to="/sorteo-rapido">Sorteo Rápido de Ganadores</Link>
            </li>
            <li>
              <Link to="/mis-sorteos">Panel de Mis Sorteos</Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="ms-footer-bottom">
        © {new Date().getFullYear()} MazzaSorteos. Plataforma Web de Sorteos Inteligentes.
      </div>
    </footer>
  );
};
