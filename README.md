# MazzaSorteos — Plataforma Web de Amigo Secreto y Sorteos Online

Aplicación web completa para organizar intercambios de regalos (**Amigo Secreto / Amigo Invisible**), ruletas interactivas y sorteos rápidos al azar, lista para abrir desde cualquier celular o navegador web.

## Funciones Principales

- **Asistente de Amigo Secreto en 3 Pasos**:
  - **Participantes individuales o pegado rápido en lote** desde WhatsApp.
  - **Exclusiones inteligentes** (*"no le puede tocar"*) con verificación matemática en tiempo real.
  - **Detalles completos del evento**: Organizador, nombre del grupo, moneda (`S/`, `$`, `€`, `MX$`, etc.), presupuesto, fecha, lugar/modalidad y reglas o mensaje adicional.
- **Compartir sin fricción**:
  - Enlace grupal único para WhatsApp con mensaje personalizado.
  - **Código QR escaneable** al instante para reuniones presenciales.
  - Enlaces privados individuales por participante.
- **Experiencia de Revelación Anti-Trampas**:
  - Confirmación de identidad y bloqueo de un solo uso (`✓`) en el servidor.
  - Memoria segura en el dispositivo del participante para que no pierda su resultado si cierra la pestaña por accidente.
  - Animación de **máquina tragamonedas** + explosión de **confeti**.
  - **Lista de Deseos / Pistas de Regalo**: Cada participante puede dejar pistas de qué le gustaría recibir y ver en vivo las pistas de la persona que le tocó.
  - **Descarga de Tarjeta HD en PNG** con todos los datos del evento.
- **Panel del Organizador + Mis Sorteos**:
  - Seguimiento en tiempo real de quiénes ya revelaron y quiénes dejaron pistas (sin revelar las asignaciones secretas).
  - Desbloqueo individual, re-sorteo completo, duplicado de lista y eliminación.
- **Herramientas Adicionales**:
  - **Ruleta Interactiva de Nombres** (`/ruleta`).
  - **Sorteo Rápido de Ganadores** (`/sorteo-rapido`).
  - **Modo Oscuro y Modo Claro** integrados.

## Ejecución Local

```bash
npm install
npm run build
npm start
```

El servidor se ejecuta en `http://localhost:3000` (o en el puerto definido por `PORT`).
