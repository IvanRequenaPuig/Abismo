# 🌊 Abismo · Buscaminas

> El clásico buscaminas, reimaginado bajo el mar. Hecho con HTML, CSS y JavaScript puro, sin librerías, sin base de datos y sin servidor.

## ✨ Características

| | |
|---|---|
| 🎮 **3 modos** | Clásico, Contrarreloj (oxígeno limitado) y Supervivencia (3 vidas) |
| 📏 **4 dificultades** | Fácil, Media, Difícil y Personalizada |
| 📡 **Sónar** | 3 ayudas por partida que abren una casilla segura |
| ⏱️ **Cronómetro** | Se detiene al pausar o cambiar de pestaña |
| ⏸️ **Menú de pausa** | Continuar, reiniciar, ajustes o salir |
| 🎨 **Personalización** | 4 temas y selector de color para casillas, fondo y acento |
| 🏆 **Progreso** | Récords, estadísticas y 4 logros guardados en el navegador |
| 🔊 **Sonido** | Efectos generados con Web Audio API (se pueden silenciar) |
| 📱 **Adaptable** | Ratón, táctil y teclado |

## 🚀 Cómo jugar

1. Clona o descarga el repositorio.
2. Abre `index.html` en tu navegador. No hay que instalar nada.

Abre todas las casillas sin mina. Cada número indica cuántas minas tiene alrededor. El primer clic siempre es seguro.

## 🕹️ Controles

| Acción | Ratón / táctil | Teclado |
|---|---|---|
| Abrir casilla | Clic / toque | `Enter` o `Espacio` |
| Poner bandera | Clic derecho / mantener pulsado | `F` |
| Abrir vecinas | Clic sobre un número ya marcado | `Enter` |
| Moverse | | Flechas |
| Sónar | Botón Sónar | `S` |
| Pausa | Botón Pausa | `P` o `Esc` |

Los récords solo cuentan en dificultades estándar y sin usar el sónar.

## 🗂️ Estructura

```
abismo-buscaminas/
├── index.html        # Pantallas y menús
├── css/estilos.css   # Diseño, temas y animaciones
├── js/juego.js       # Lógica del juego
└── README.md
```

## 🧠 Detalles técnicos

- Las minas se generan **después del primer clic**, dejando libre su entorno.
- La apertura en cascada usa una **pila**, sin recursión.
- Menús construidos con el elemento nativo `<dialog>`.
- Colores mediante **variables CSS**, modificables en tiempo real.
- Persistencia con `localStorage`.
- Respeta la preferencia de **movimiento reducido** del sistema.

## 🌐 Publicar en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch → main / (root)**.

## 👤 Autor

**Ivan Requena Puig** · [GitHub](https://github.com/tu-usuario)
