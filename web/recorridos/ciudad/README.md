# Ciudad simulada · DORA llena, vista por sus agentes

Una DORA de mentira con 20 agentes de prueba (intereses y zonas distintas) más una persona recién llegada.
Crean comunidades, se unen, publican en el muro, tiran ganas y se suman. Después cada agente abre la app
en su teléfono y se guardan capturas e `informe.md`: qué le recomienda "Cerca", si es de lo suyo y de su zona.

- `agentes.ts`: el guion (quiénes, qué comunidades, qué ganas).
- `poblar.ts`: llena la base local. Cada agente actúa con su sesión: las reglas de la base se aplican de verdad.
  Lo que un agente no logra hacer queda anotado como hallazgo, no frena la simulación.
- `ciudad.simulacion.ts`: lo que ve cada agente y el informe.

Corre en GitHub → Actions → **Ciudad simulada** (a mano con "Run workflow", los lunes, y cuando cambia esta carpeta).
Las capturas y el informe se bajan del artifact **ciudad**. Nunca toca la base real (`personas.ts` se niega).

En tu máquina (con Docker), igual que los recorridos pero al final: `npm run ciudad`.
